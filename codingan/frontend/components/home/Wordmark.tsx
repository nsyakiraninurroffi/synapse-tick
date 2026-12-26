'use client';

import DraggableWord from './draggable-word/DraggableWord';
import './draggable-word/draggable-word.css';
import HandNote from '@/components/ui/HandNote';

/** Nama SynapseTick di puncak beranda. Huruf bisa diseret, diketuk, atau disapu kursor, lalu pulang sendiri. */
export default function Wordmark() {
  return (
    <div className="relative z-20 mx-auto max-w-7xl px-4 pb-1 pt-1 sm:px-6">
      <DraggableWord word="SynapseTick" />
      <HandNote arrow="left" className="pointer-events-none absolute bottom-3 right-6 hidden lg:flex">
        seret hurufnya
      </HandNote>
    </div>
  );
}
