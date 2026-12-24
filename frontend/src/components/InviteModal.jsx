import React, { useRef } from 'react';
import { QRCodeCanvas } from 'qrcode.react';

export default function InviteModal({ tripId, title, onClose }) {
  const qrRef = useRef(null);
  const link = `${window.location.origin}/?join=${encodeURIComponent(tripId)}`;
  const text = `Join "${title}" on SmartSettle\nCode: ${tripId}\n${link}`;

  const shareLink = () => {
    if (navigator.share) navigator.share({ text }).catch(() => {});
    else navigator.clipboard.writeText(text).then(() => alert('Invite copied!'));
  };

  const shareQR = () => {
    qrRef.current.querySelector('canvas').toBlob((blob) => {
      const file = new File([blob], `${tripId}-invite.png`, { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) {
        navigator.share({ files: [file], text }).catch(() => {});
      } else {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(file);
        a.download = file.name;
        a.click();
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl p-6 w-full max-w-xs text-center space-y-4">
        <h2 className="text-lg font-black text-slate-800">Invite to {title}</h2>
        <div ref={qrRef} className="flex justify-center">
          <QRCodeCanvas value={link} size={220} marginSize={4} />
        </div>
        <p className="font-mono font-bold text-slate-700">{tripId}</p>
        <button onClick={shareQR} className="w-full py-3 rounded-xl bg-[#3b5042] text-white font-bold text-sm">Share QR code</button>
        <button onClick={shareLink} className="w-full py-3 rounded-xl bg-slate-100 text-slate-700 font-bold text-sm">Share link</button>
        <button onClick={onClose} className="text-xs font-bold text-slate-400">Close</button>
      </div>
    </div>
  );
}