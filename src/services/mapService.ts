import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import { env } from '../config/env';
import { db } from '../firebase';
import type { MapLayoutDoc, PlotData } from '../types/models';
import { mapLayoutFromDoc, plotFromDoc, plotToMap } from './mappers';

const NOTIFY_STATUSES = new Set(['Booked', 'Sold', 'Reserved']);

class MapService {
  subscribeLayouts(
    cb: (list: MapLayoutDoc[]) => void,
    onError?: (err: Error) => void,
  ): () => void {
    const ids = env.maps.ids;
    if (ids.length === 0) {
      cb([]);
      return () => {};
    }

    const byId = new Map<string, MapLayoutDoc | null>();
    const emit = () => {
      const list: MapLayoutDoc[] = [];
      for (const id of ids) {
        const item = byId.get(id);
        if (item) list.push(item);
      }
      cb(list);
    };

    const unsubs = ids.map((id) =>
      onSnapshot(
        doc(db, 'maps', id),
        (snap) => {
          byId.set(id, snap.exists() ? mapLayoutFromDoc(snap.data(), snap.id) : null);
          emit();
        },
        (err) => onError?.(err),
      ),
    );

    return () => unsubs.forEach((u) => u());
  }

  async getDefaultMap(): Promise<MapLayoutDoc | null> {
    const targetId = env.maps.defaultId;
    if (!targetId) return null;
    const snap = await getDoc(doc(db, 'maps', targetId));
    if (!snap.exists()) return null;
    return mapLayoutFromDoc(snap.data(), snap.id);
  }

  async getMapById(mapId: string): Promise<MapLayoutDoc | null> {
    const snap = await getDoc(doc(db, 'maps', mapId));
    if (!snap.exists()) return null;
    return mapLayoutFromDoc(snap.data(), snap.id);
  }

  subscribeMapById(
    mapId: string,
    cb: (layout: MapLayoutDoc | null) => void,
    onError?: (err: Error) => void,
  ): () => void {
    return onSnapshot(
      doc(db, 'maps', mapId),
      (snap) => cb(snap.exists() ? mapLayoutFromDoc(snap.data(), snap.id) : null),
      (err) => onError?.(err),
    );
  }

  async getAllMaps(): Promise<MapLayoutDoc[]> {
    const ids = env.maps.ids;
    if (ids.length === 0) return [];
    const snaps = await Promise.all(ids.map((id) => getDoc(doc(db, 'maps', id))));
    return snaps
      .filter((s) => s.exists())
      .map((s) => mapLayoutFromDoc(s.data()!, s.id));
  }

  async createLayout(name: string, plots: PlotData[]): Promise<string> {
    const ref = await addDoc(collection(db, 'maps'), {
      name: name.trim(),
      createdDate: serverTimestamp(),
      isEnabled: true,
      plots: plots.map(plotToMap),
    });
    return ref.id;
  }

  async deleteLayout(mapId: string): Promise<void> {
    await deleteDoc(doc(db, 'maps', mapId));
  }

  async toggleMapEnabled(mapId: string, enabled: boolean): Promise<void> {
    await updateDoc(doc(db, 'maps', mapId), { isEnabled: enabled });
  }

  async renameMap(mapId: string, newName: string): Promise<void> {
    await updateDoc(doc(db, 'maps', mapId), { name: newName.trim() });
  }

  async sendNotification(params: {
    title: string;
    body: string;
    mapId: string;
    mapName: string;
    plotNos?: string[];
  }): Promise<void> {
    try {
      await addDoc(collection(db, 'notifications'), {
        title: params.title,
        body: params.body,
        mapId: params.mapId,
        mapName: params.mapName,
        plotNos: (params.plotNos ?? []).slice(0, 30),
        audience: ['admins', 'employees'],
        createdAt: serverTimestamp(),
      });
    } catch {
      // Never block edit
    }
  }

  async updateSinglePlot(
    mapId: string,
    mapName: string,
    oldPlot: PlotData,
    updatedPlot: PlotData,
    index: number,
  ): Promise<void> {
    const mapRef = doc(db, 'maps', mapId);
    const snap = await getDoc(mapRef);
    if (!snap.exists()) throw new Error('Map not found');

    const rawPlots = [...((snap.data().plots as Record<string, unknown>[]) ?? [])];
    rawPlots[index] = {
      ...(rawPlots[index] ?? {}),
      ...plotToMap(updatedPlot),
    };
    await updateDoc(mapRef, { plots: rawPlots });

    if (updatedPlot.firestoreId) {
      await updateDoc(doc(db, 'plots', updatedPlot.firestoreId), plotToMap(updatedPlot));
    }

    if (oldPlot.status !== updatedPlot.status && NOTIFY_STATUSES.has(updatedPlot.status)) {
      await this.sendNotification({
        title: `Plot ${updatedPlot.status}`,
        body: `Plot ${updatedPlot.plotNo} is now ${updatedPlot.status} in ${mapName}`,
        mapId,
        mapName,
        plotNos: [updatedPlot.plotNo],
      });
    }

    if (oldPlot.rlStatus !== updatedPlot.rlStatus) {
      await this.sendNotification({
        title: 'RL status updated',
        body: `Plot ${updatedPlot.plotNo} RL status: ${updatedPlot.rlStatus}`,
        mapId,
        mapName,
        plotNos: [updatedPlot.plotNo],
      });
    }
  }

  async markPlotBooked(params: {
    mapId: string;
    mapName: string;
    srNo: string;
    plotNo: string;
    ownerName: string;
    contactPhone: string;
  }): Promise<void> {
    const mapRef = doc(db, 'maps', params.mapId);
    const snap = await getDoc(mapRef);
    if (!snap.exists()) return;

    const rawPlots = [...((snap.data().plots as Record<string, unknown>[]) ?? [])];
    const idx = rawPlots.findIndex(
      (p) =>
        (params.srNo && String(p.srNo ?? '') === params.srNo) ||
        (params.plotNo &&
          String(p.plotNo ?? '').toLowerCase() === params.plotNo.toLowerCase()),
    );
    if (idx === -1) return;

    const oldPlot = plotFromDoc(rawPlots[idx]);
    const updatedPlot: PlotData = {
      ...oldPlot,
      status: 'Booked',
      ownerName: params.ownerName || oldPlot.ownerName,
      contactPhone: params.contactPhone || oldPlot.contactPhone,
    };

    rawPlots[idx] = {
      ...rawPlots[idx],
      ...plotToMap(updatedPlot),
    };
    await updateDoc(mapRef, { plots: rawPlots });

    if (oldPlot.firestoreId) {
      await updateDoc(doc(db, 'plots', oldPlot.firestoreId), plotToMap(updatedPlot));
    }

    if (oldPlot.status !== 'Booked') {
      await this.sendNotification({
        title: 'Plot Booked',
        body: `Plot ${updatedPlot.plotNo} is now Booked in ${params.mapName}`,
        mapId: params.mapId,
        mapName: params.mapName,
        plotNos: [updatedPlot.plotNo],
      });
    }
  }

  async resetPlotAvailable(params: {
    mapId?: string;
    projectName?: string;
    plotNo: string;
  }): Promise<void> {
    const targetPlotNo = params.plotNo.trim().toLowerCase();
    if (!targetPlotNo) return;

    const candidateIds: string[] = [];
    if (params.mapId) candidateIds.push(params.mapId);
    for (const id of env.maps.ids) {
      if (!candidateIds.includes(id)) candidateIds.push(id);
    }
    if (env.maps.defaultId && !candidateIds.includes(env.maps.defaultId)) {
      candidateIds.push(env.maps.defaultId);
    }
    if (candidateIds.length === 0) return;

    const snaps = await Promise.all(candidateIds.map((id) => getDoc(doc(db, 'maps', id))));
    const projLower = (params.projectName ?? '').trim().toLowerCase();

    // Prefer exact mapId or matching projectName first
    const ordered = snaps
      .filter((s) => s.exists())
      .sort((a, b) => {
        const aExact = a.id === params.mapId || String(a.data()?.name ?? '').trim().toLowerCase() === projLower;
        const bExact = b.id === params.mapId || String(b.data()?.name ?? '').trim().toLowerCase() === projLower;
        return Number(bExact) - Number(aExact);
      });

    for (const snap of ordered) {
      const mapRef = doc(db, 'maps', snap.id);
      const rawPlots = [...((snap.data()?.plots as Record<string, unknown>[]) ?? [])];
      const idx = rawPlots.findIndex(
        (p) => String(p.plotNo ?? '').trim().toLowerCase() === targetPlotNo,
      );

      let updatedAny = false;
      if (idx !== -1) {
        const oldPlot = plotFromDoc(rawPlots[idx]);
        const updatedPlot: PlotData = {
          ...oldPlot,
          status: 'Available',
          ownerName: '',
          contactPhone: '',
        };
        rawPlots[idx] = {
          ...rawPlots[idx],
          ...plotToMap(updatedPlot),
        };
        await updateDoc(mapRef, { plots: rawPlots });
        if (oldPlot.firestoreId) {
          await updateDoc(doc(db, 'plots', oldPlot.firestoreId), plotToMap(updatedPlot));
        }
        updatedAny = true;
      }

      // Also update maps/{id}/plots subcollection if used
      const subSnap = await getDocs(collection(db, 'maps', snap.id, 'plots'));
      for (const plotDoc of subSnap.docs) {
        if (String(plotDoc.data().plotNo ?? '').trim().toLowerCase() === targetPlotNo) {
          await updateDoc(plotDoc.ref, {
            status: 'Available',
            ownerName: '',
            contactPhone: '',
          });
          updatedAny = true;
        }
      }

      if (updatedAny) return;
    }
  }

  async deleteSinglePlot(mapId: string, plot: PlotData): Promise<void> {
    const mapRef = doc(db, 'maps', mapId);
    const snap = await getDoc(mapRef);
    if (!snap.exists()) return;

    const rawPlots = ((snap.data().plots as Record<string, unknown>[]) ?? []).filter(
      (p) => String(p.srNo ?? '') !== plot.srNo,
    );
    await updateDoc(mapRef, { plots: rawPlots });

    if (plot.firestoreId) {
      await deleteDoc(doc(db, 'plots', plot.firestoreId));
    }
  }

  async bulkUpdatePlots(params: {
    mapId: string;
    mapName: string;
    newPlots: PlotData[];
    changedIndices: Set<number>;
    notification?: { title: string; body: string; plotNos: string[] };
  }): Promise<void> {
    const mapRef = doc(db, 'maps', params.mapId);
    const snap = await getDoc(mapRef);
    if (!snap.exists()) throw new Error('Map not found');

    const rawPlots = [...((snap.data().plots as Record<string, unknown>[]) ?? [])];
    params.changedIndices.forEach((i) => {
      if (i < rawPlots.length) {
        rawPlots[i] = {
          ...(rawPlots[i] ?? {}),
          ...plotToMap(params.newPlots[i]),
        };
      }
    });

    await updateDoc(mapRef, { plots: rawPlots });

    if (params.notification) {
      await this.sendNotification({
        title: params.notification.title,
        body: params.notification.body,
        mapId: params.mapId,
        mapName: params.mapName,
        plotNos: params.notification.plotNos,
      });
    }
  }

  async findPlotAcrossMaps(queryStr: string): Promise<{
    plot: PlotData;
    mapId: string;
    mapName: string;
    index: number;
  } | null> {
    const qLower = queryStr.trim().toLowerCase();
    if (!qLower || env.maps.ids.length === 0) return null;

    const mapSnaps = await Promise.all(
      env.maps.ids.map((id) => getDoc(doc(db, 'maps', id))),
    );

    for (const mapDoc of mapSnaps) {
      if (!mapDoc.exists()) continue;
      const mapData = mapDoc.data();
      const mapName = String(mapData.name ?? mapDoc.id);

      const subSnap = await getDocs(collection(db, 'maps', mapDoc.id, 'plots'));
      for (const plotDoc of subSnap.docs) {
        const pData = plotDoc.data();
        const pNo = String(pData.plotNo ?? '').toLowerCase();
        const sNo = String(pData.srNo ?? '').toLowerCase();
        if (pNo === qLower || sNo === qLower) {
          return {
            plot: plotFromDoc(pData, plotDoc.id),
            mapId: mapDoc.id,
            mapName,
            index: -1,
          };
        }
      }

      const plotsArr = Array.isArray(mapData.plots) ? mapData.plots : [];
      for (let i = 0; i < plotsArr.length; i++) {
        const pData = (plotsArr[i] as Record<string, unknown>) || {};
        const pNo = String(pData.plotNo ?? '').toLowerCase();
        if (pNo === qLower) {
          return {
            plot: plotFromDoc(pData),
            mapId: mapDoc.id,
            mapName,
            index: i,
          };
        }
      }
    }
    return null;
  }

  async getAllPlotEntries(): Promise<PlotData[]> {
    if (env.maps.ids.length === 0) return [];
    const mapSnaps = await Promise.all(
      env.maps.ids.map((id) => getDoc(doc(db, 'maps', id))),
    );
    const all: PlotData[] = [];
    mapSnaps.forEach((d) => {
      if (!d.exists()) return;
      const plotsArr = Array.isArray(d.data().plots) ? d.data().plots : [];
      plotsArr.forEach((raw: unknown) => {
        const plot = plotFromDoc((raw as Record<string, unknown>) || {});
        if (plot.type === 'plot') all.push(plot);
      });
    });
    all.sort((a, b) => a.plotNo.localeCompare(b.plotNo));
    return all;
  }
}

export const mapService = new MapService();
