import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ViewStyle } from 'react-native';
import { SeatStatus } from '@yolcu/types';
import { Colors } from '../../constants/colors';

interface SeatButtonProps {
  number: number;
  status: SeatStatus;
  onPress: (number: number) => void;
  size?: number;
}

function seatColor(status: SeatStatus): string {
  switch (status) {
    case SeatStatus.AVAILABLE:
      return Colors.seatAvailable;
    case SeatStatus.SELECTED:
      return Colors.seatSelected;
    case SeatStatus.RESERVED:
      return Colors.seatReserved;
    case SeatStatus.OCCUPIED:
      return Colors.seatOccupied;
    default:
      return Colors.border;
  }
}

export default function SeatButton({ number, status, onPress, size = 48 }: SeatButtonProps) {
  const isDisabled = status === SeatStatus.RESERVED || status === SeatStatus.OCCUPIED;

  const seatStyle: ViewStyle = {
    width: size,
    height: size,
    borderRadius: 8,
    backgroundColor: seatColor(status),
    alignItems: 'center',
    justifyContent: 'center',
    opacity: isDisabled ? 0.6 : 1,
    // Seat back curve at top
    borderTopLeftRadius: size * 0.3,
    borderTopRightRadius: size * 0.3,
    borderBottomLeftRadius: 4,
    borderBottomRightRadius: 4,
  };

  return (
    <TouchableOpacity
      style={seatStyle}
      onPress={() => onPress(number)}
      disabled={isDisabled}
      activeOpacity={0.75}
      accessibilityLabel={`Koltuk ${number}, ${status}`}
    >
      <Text style={[styles.number, { fontSize: size < 44 ? 10 : 13 }]}>{number}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  number: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
