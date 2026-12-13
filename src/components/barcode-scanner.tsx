"use client";
import { useEffect, useRef, useState } from "react";
import { BrowserMultiFormatReader } from "@zxing/browser";

export default function BarcodeScanner({ onDetected, onClose }: { onDetected: (value: string) => void; onClose: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState("");
  const onDetectedRef = useRef(onDetected);
  onDetectedRef.current = onDetected;
  useEffect(() => {
    let active = true;
    let controls: { stop: () => void } | undefined;
    const reader = new BrowserMultiFormatReader();
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("Camera access is not available in this browser. Use the barcode search field instead.");
      return;
    }
    reader.decodeFromConstraints({ video: { facingMode: { ideal: "environment" } } }, videoRef.current!, (result, _err, nextControls) => {
      controls = nextControls;
      if (active && result) {
        active = false;
        controls?.stop();
        onDetectedRef.current(result.getText());
      }
    }).then(nextControls => {
      controls = nextControls;
      if (!active) controls.stop();
    }).catch(() => setError("Unable to start the camera. Allow camera permission and use HTTPS."));
    return () => { active = false; controls?.stop(); reader.reset(); };
  }, []);
  return <div className="panel scanner-panel"><div className="panel-title"><div><h2>Scan product barcode</h2><p>Point your mobile camera at the product label.</p></div><button className="button secondary" onClick={onClose}>Close</button></div><video ref={videoRef} className="barcode-video" style={{ width: "100%", maxHeight: 420, background: "#111", borderRadius: 12 }} muted playsInline autoPlay />{error && <div className="notice"><span>!</span><p>{error}</p></div>}</div>;
}
