export type DriverMessage = {
  id: string;
  driverId: string;
  from: 'admin' | 'driver';
  text: string;
  time: string;
};

const messageStore: DriverMessage[] = [];

export function getDriverMessages(driverId: string): DriverMessage[] {
  return messageStore.filter((m) => m.driverId === driverId);
}

export function addDriverMessage(params: {
  driverId: string;
  from: 'admin' | 'driver';
  text: string;
}): DriverMessage {
  const msg: DriverMessage = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    driverId: params.driverId,
    from: params.from,
    text: params.text.trim(),
    time: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
  };
  messageStore.push(msg);
  return msg;
}
