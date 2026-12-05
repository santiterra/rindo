import { useState } from 'react';
import { ExternalLink, RotateCw, Smartphone } from 'lucide-react';

interface DevicePreset {
  id: string;
  label: string;
  width: number;
  height: number;
}

const DEVICES: DevicePreset[] = [
  { id: 'iphone-15-pro', label: 'iPhone 15 Pro', width: 393, height: 852 },
  { id: 'iphone-se', label: 'iPhone SE', width: 375, height: 667 },
  { id: 'pixel-8', label: 'Pixel 8', width: 412, height: 915 },
  { id: 'ipad-mini', label: 'iPad Mini', width: 768, height: 1024 },
];

export function DevMobileEmulator() {
  const [deviceId, setDeviceId] = useState<string>('iphone-15-pro');
  const [landscape, setLandscape] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const preset = DEVICES.find((d) => d.id === deviceId) ?? DEVICES[0];
  const frameWidth = landscape ? preset.height : preset.width;
  const frameHeight = landscape ? preset.width : preset.height;

  return (
    <div className="flex min-h-screen flex-col items-center bg-[#111114] px-4 py-4 text-[#F5F5F7]">
      {/* Emulator Toolbar */}
      <div className="mb-4 flex flex-wrap items-center justify-center gap-2 rounded-full border border-white/10 bg-[#1C1C1E]/95 px-3.5 py-2 shadow-[0_12px_32px_rgba(0,0,0,0.45)] backdrop-blur-xl">
        <div className="flex items-center gap-1.5 pr-1 text-[12.5px] font-semibold text-[#64B5FF]">
          <Smartphone className="h-4 w-4" />
          <span>Emulador Mobile</span>
        </div>

        <div className="flex items-center gap-1 rounded-full bg-white/[0.07] p-0.5">
          {DEVICES.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => setDeviceId(d.id)}
              className={`cursor-pointer rounded-full px-2.5 py-1 text-[12px] font-medium transition-colors ${
                deviceId === d.id
                  ? 'bg-[#0A84FF] text-white shadow-sm'
                  : 'text-[#AEAEB2] hover:text-white'
              }`}
            >
              {d.label}
            </button>
          ))}
        </div>

        <span className="tabular-nums px-1 text-[11.5px] text-[#8E8E93]">
          {frameWidth} × {frameHeight}
        </span>

        <button
          type="button"
          onClick={() => setLandscape((prev) => !prev)}
          className="cursor-pointer rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-1 text-[11.5px] font-medium text-[#E5E5EA] transition-colors hover:bg-white/[0.12]"
        >
          Rotar
        </button>

        <button
          type="button"
          onClick={() => setReloadKey((k) => k + 1)}
          title="Recargar vista"
          aria-label="Recargar vista"
          className="cursor-pointer flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-white/[0.06] text-[#E5E5EA] transition-colors hover:bg-white/[0.12]"
        >
          <RotateCw className="h-3.5 w-3.5" />
        </button>

        <a
          href="/"
          className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-1 text-[11.5px] font-medium text-[#E5E5EA] transition-colors hover:bg-white/[0.12]"
        >
          <span>Vista completa</span>
          <ExternalLink className="h-3 w-3" />
        </a>
      </div>

      {/* Realistic Phone Bezel */}
      <div
        style={{ width: `${frameWidth + 24}px`, height: `${frameHeight + 24}px` }}
        className="relative flex items-center justify-center rounded-[46px] border-[3px] border-[#3A3A3C] bg-[#000000] p-3 shadow-[0_30px_90px_rgba(0,0,0,0.75)] transition-all duration-200"
      >
        <div
          style={{ width: `${frameWidth}px`, height: `${frameHeight}px` }}
          className="relative overflow-hidden rounded-[36px] bg-[#F5F5F7] dark:bg-[#0D0D0F]"
        >
          <iframe
            key={reloadKey}
            src="/"
            title={`Rindo - ${preset.label}`}
            style={{ width: `${frameWidth}px`, height: `${frameHeight}px` }}
            className="border-0"
          />
        </div>
      </div>
    </div>
  );
}
