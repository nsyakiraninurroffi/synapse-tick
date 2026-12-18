'use client';

import { useParams } from 'next/navigation';
import { useApi } from '@/lib/hooks';
import type { PublicEvent } from '@/lib/types';
import type { StadiumLayout } from '@/lib/stadium3d';
import { Failure, Loading } from '@/components/ui';
import { SeatPicker } from '@/components/seats/SeatPicker';

export interface SeatData { layout: StadiumLayout; available: Record<string, number>; taken: string[] }

export default function SeatPage() {
  const { id } = useParams<{ id: string }>();
  const { data: event, error } = useApi<PublicEvent>(`/events/${id}`);
  const seats = useApi<SeatData>(`/events/${id}/seats`);

  const failed = error || seats.error;
  if (failed) return <Failure message={failed} retry={seats.reload} />;
  if (!event || !seats.data) return <Loading />;
  return <SeatPicker event={event} data={seats.data} reload={seats.reload} />;
}
