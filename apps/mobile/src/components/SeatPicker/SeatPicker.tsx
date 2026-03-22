/**
 * SeatPicker
 *
 * Renders an interactive bus/sprinter seat map.
 * Layout rules:
 *   SPRINTER_15  → 4 columns (2+aisle+1), 4 rows + 3 back bench seats
 *   BUS_40       → 4 columns (2+aisle+2), 10 rows + 5 back bench seats
 *
 * Seat numbering starts from front-left, goes row by row.
 */

import React, { useMemo } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { VehicleType, Seat, SeatStatus } from '@yolcu/types';
import SeatButton from './SeatButton';
import SeatLegend from './SeatLegend';
import { Colors } from '../../constants/colors';

interface SeatPickerProps {
  vehicleType: VehicleType;
  seats: Seat[];
  selectedSeat: number | null;
  onSelectSeat: (seatNumber: number) => void;
}

// ── Layout config per vehicle type ────────────────────────────────────────────

interface LayoutConfig {
  leftCols: number;  // seats left of aisle
  rightCols: number; // seats right of aisle
  totalSeats: number;
  backBenchCount: number;
  seatSize: number;
}

const LAYOUT: Record<VehicleType, LayoutConfig> = {
  [VehicleType.SPRINTER_15]: {
    leftCols: 2,
    rightCols: 1,
    totalSeats: 15,
    backBenchCount: 3,
    seatSize: 52,
  },
  [VehicleType.BUS_40]: {
    leftCols: 2,
    rightCols: 2,
    totalSeats: 40,
    backBenchCount: 5,
    seatSize: 44,
  },
};

// ── Helpers ───────────────────────────────────────────────────────────────────

function buildSeatMatrix(config: LayoutConfig): number[][] {
  const { leftCols, rightCols, totalSeats, backBenchCount } = config;
  const colsPerRow = leftCols + rightCols;
  const regularSeats = totalSeats - backBenchCount;
  const rowCount = Math.ceil(regularSeats / colsPerRow);

  const rows: number[][] = [];
  let seatNum = 1;

  // Regular rows — driver seat row (row 0) is special: seat 1 is driver
  for (let r = 0; r < rowCount; r++) {
    const row: (number | 0)[] = [];
    for (let c = 0; c < leftCols + rightCols; c++) {
      if (seatNum <= regularSeats) {
        row.push(seatNum++);
      } else {
        row.push(0);
      }
    }
    rows.push(row);
  }

  // Back bench
  const bench: number[] = [];
  for (let b = 0; b < backBenchCount; b++) {
    if (seatNum <= totalSeats) bench.push(seatNum++);
  }
  rows.push(bench);

  return rows;
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function SeatPicker({ vehicleType, seats, selectedSeat, onSelectSeat }: SeatPickerProps) {
  const config = LAYOUT[vehicleType];
  const seatMatrix = useMemo(() => buildSeatMatrix(config), [config]);

  const seatMap = useMemo(() => {
    const map = new Map<number, Seat>();
    seats.forEach((s) => map.set(s.number, s));
    return map;
  }, [seats]);

  function getStatus(num: number): SeatStatus {
    if (num === selectedSeat) return SeatStatus.SELECTED;
    return seatMap.get(num)?.status ?? SeatStatus.AVAILABLE;
  }

  const handlePress = (num: number) => {
    onSelectSeat(selectedSeat === num ? -1 : num);
  };

  const vehicleLabel =
    vehicleType === VehicleType.SPRINTER_15 ? 'Sprinter (15 Koltuk)' : 'Otobüs (40 Koltuk)';
  const availableCount = seats.filter((s) => s.status === SeatStatus.AVAILABLE).length;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.vehicleLabel}>{vehicleLabel}</Text>
        <Text style={styles.availability}>
          <Text style={styles.availableNum}>{availableCount}</Text> boş koltuk
        </Text>
      </View>

      <SeatLegend />

      <ScrollView contentContainerStyle={styles.busWrapper} showsVerticalScrollIndicator={false}>
        {/* Bus outline */}
        <View style={[styles.busBody, { width: getBusWidth(config) }]}>
          {/* Driver area */}
          <View style={styles.driverRow}>
            <View style={[styles.driverSeat, { width: config.seatSize, height: config.seatSize }]}>
              <Text style={styles.driverIcon}>🚌</Text>
            </View>
            <Text style={styles.driverLabel}>Şoför</Text>
          </View>

          <View style={styles.divider} />

          {/* Seat rows */}
          {seatMatrix.map((row, rowIndex) => {
            const isLastRow = rowIndex === seatMatrix.length - 1;

            if (isLastRow) {
              // Back bench: render all in a single row, no aisle gap
              return (
                <View key="back-bench" style={styles.backBench}>
                  {row.map((num) => (
                    <SeatButton
                      key={num}
                      number={num}
                      status={getStatus(num)}
                      onPress={handlePress}
                      size={config.seatSize}
                    />
                  ))}
                </View>
              );
            }

            return (
              <View key={rowIndex} style={styles.row}>
                {/* Left block */}
                <View style={styles.seatBlock}>
                  {row.slice(0, config.leftCols).map((num) =>
                    num > 0 ? (
                      <SeatButton
                        key={num}
                        number={num}
                        status={getStatus(num)}
                        onPress={handlePress}
                        size={config.seatSize}
                      />
                    ) : (
                      <View key={`empty-${rowIndex}`} style={{ width: config.seatSize }} />
                    )
                  )}
                </View>

                {/* Aisle */}
                <View style={styles.aisle}>
                  <Text style={styles.rowNum}>{rowIndex + 1}</Text>
                </View>

                {/* Right block */}
                <View style={styles.seatBlock}>
                  {row.slice(config.leftCols).map((num) =>
                    num > 0 ? (
                      <SeatButton
                        key={num}
                        number={num}
                        status={getStatus(num)}
                        onPress={handlePress}
                        size={config.seatSize}
                      />
                    ) : (
                      <View key={`empty-r-${rowIndex}`} style={{ width: config.seatSize }} />
                    )
                  )}
                </View>
              </View>
            );
          })}

          <View style={styles.busBottom} />
        </View>
      </ScrollView>

      {/* Selection summary */}
      {selectedSeat && selectedSeat > 0 && (
        <View style={styles.selectionBadge}>
          <Text style={styles.selectionText}>
            Koltuk <Text style={styles.selectionNum}>{selectedSeat}</Text> seçildi
          </Text>
        </View>
      )}
    </View>
  );
}

function getBusWidth(config: LayoutConfig): number {
  const GAP = 8;
  const AISLE = 32;
  const PADDING = 32;
  return (config.leftCols + config.rightCols) * config.seatSize +
    (config.leftCols + config.rightCols - 1) * GAP +
    AISLE +
    PADDING;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  vehicleLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  availability: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  availableNum: {
    fontWeight: '700',
    color: Colors.seatAvailable,
  },
  busWrapper: {
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 8,
  },
  busBody: {
    backgroundColor: Colors.surface,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: Colors.border,
    paddingVertical: 16,
    paddingHorizontal: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  driverRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-end',
    marginRight: 4,
    marginBottom: 4,
    gap: 8,
  },
  driverSeat: {
    backgroundColor: Colors.seatDriver,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  driverIcon: {
    fontSize: 20,
  },
  driverLabel: {
    fontSize: 12,
    color: Colors.textMuted,
    fontWeight: '500',
  },
  divider: {
    width: '90%',
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 0,
  },
  seatBlock: {
    flexDirection: 'row',
    gap: 8,
  },
  aisle: {
    width: 32,
    alignItems: 'center',
  },
  rowNum: {
    fontSize: 10,
    color: Colors.textMuted,
  },
  backBench: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  busBottom: {
    width: 80,
    height: 12,
    backgroundColor: Colors.border,
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
    marginTop: 12,
  },
  selectionBadge: {
    margin: 16,
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  selectionText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  selectionNum: {
    color: Colors.accentLight,
    fontWeight: '800',
    fontSize: 18,
  },
});
