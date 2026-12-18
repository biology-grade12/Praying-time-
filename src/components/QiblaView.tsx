import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Compass, Info, MapPin, Smartphone } from 'lucide-react';
import { City } from '../types/app';
import { triggerHaptic } from '../utils/soundEngine';

interface QiblaViewProps {
  city: City;
  qiblaBearing: number;
  qiblaDistanceKm: number;
  onOpenCityPicker: () => void;
}

interface DeviceOrientationEventiOS extends DeviceOrientationEvent {
  webkitCompassHeading?: number;
}

interface DeviceOrientationStaticWithPermission {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

function normalizeAngle(angle: number): number {
  return ((angle % 360) + 360) % 360;
}

function shortestAngleDiff(a: number, b: number): number {
  let diff = normalizeAngle(a - b);
  if (diff > 180) diff -= 360;
  return Math.abs(diff);
}

export const QiblaView: React.FC<QiblaViewProps> = ({
  city,
  qiblaBearing,
  qiblaDistanceKm,
  onOpenCityPicker,
}) => {
  const [heading, setHeading] = useState<number>(0);
  const [sensorActive, setSensorActive] = useState<boolean>(false);
  const [needsPermission, setNeedsPermission] = useState<boolean>(false);
  const [permissionDenied, setPermissionDenied] = useState<boolean>(false);
  const [hasHardwareSensor, setHasHardwareSensor] = useState<boolean>(false);
  const wasAlignedRef = useRef<boolean>(false);

  useEffect(() => {
    const DOE = window.DeviceOrientationEvent as unknown as
      | DeviceOrientationStaticWithPermission
      | undefined;

    if (DOE && typeof DOE.requestPermission === 'function') {
      setNeedsPermission(true);
    } else if (typeof window !== 'undefined' && 'DeviceOrientationEvent' in window) {
      setSensorActive(true);
    }
  }, []);

  useEffect(() => {
    if (!sensorActive) return;

    const handleOrientation = (event: DeviceOrientationEvent) => {
      const iosEvent = event as DeviceOrientationEventiOS;
      let compassHeading: number | null = null;

      if (typeof iosEvent.webkitCompassHeading === 'number') {
        compassHeading = iosEvent.webkitCompassHeading;
      } else if (typeof event.alpha === 'number') {
        // Standard alpha is counter-clockwise from North on absolute sensors
        compassHeading = 360 - event.alpha;
      }

      if (compassHeading !== null && !Number.isNaN(compassHeading)) {
        setHasHardwareSensor(true);
        setHeading(normalizeAngle(compassHeading));
      }
    };

    window.addEventListener('deviceorientationabsolute' as keyof WindowEventMap, handleOrientation as EventListener);
    window.addEventListener('deviceorientation', handleOrientation);

    return () => {
      window.removeEventListener('deviceorientationabsolute' as keyof WindowEventMap, handleOrientation as EventListener);
      window.removeEventListener('deviceorientation', handleOrientation);
    };
  }, [sensorActive]);

  const handleRequestIOSCompass = async () => {
    const DOE = window.DeviceOrientationEvent as unknown as
      | DeviceOrientationStaticWithPermission
      | undefined;
    if (DOE && typeof DOE.requestPermission === 'function') {
      try {
        const result = await DOE.requestPermission();
        if (result === 'granted') {
          setNeedsPermission(false);
          setPermissionDenied(false);
          setSensorActive(true);
        } else {
          setPermissionDenied(true);
        }
      } catch {
        setPermissionDenied(true);
      }
    } else {
      setNeedsPermission(false);
      setSensorActive(true);
    }
  };

  const angleError = shortestAngleDiff(heading, qiblaBearing);
  const isAligned = angleError <= 4;

  useEffect(() => {
    if (isAligned && !wasAlignedRef.current && hasHardwareSensor) {
      triggerHaptic([18, 40, 18]);
    }
    wasAlignedRef.current = isAligned;
  }, [isAligned, hasHardwareSensor]);

  // Dial rotates opposite to device heading so North stays at true North
  const dialRotation = -heading;
  // Relative angle of Kaaba from phone's top edge
  const kaabaRelativeAngle = normalizeAngle(qiblaBearing - heading);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Interactive Compass Card */}
        <section className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#10211C] border border-emerald-950/10 dark:border-emerald-400/15 p-6 flex flex-col items-center">
          <div className="w-full flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-lg font-bold text-[#0E1F1A] dark:text-[#EDF4F1]">
                قیبلەنما
              </h2>
              <p className="text-xs text-[#4A635B] dark:text-[#9BB5AC] mt-0.5">
                گۆشەی قیبلە بۆ {city.nameKu}
              </p>
            </div>

            <button
              type="button"
              onClick={onOpenCityPicker}
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#EEF3F0] dark:bg-[#162C25] text-xs font-semibold text-[#0F5D46] dark:text-[#DFB95E] flex items-center gap-1.5 hover:opacity-90 transition-opacity"
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>{city.nameKu}</span>
            </button>
          </div>

          {/* Alignment Banner */}
          <div
            className={`w-full max-w-xs mb-5 py-2.5 px-4 rounded-2xl border text-center text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
              isAligned
                ? 'bg-[#0F5D46] text-white border-[#0F5D46] dark:bg-[#249F7A] dark:text-[#08120F] dark:border-[#249F7A]'
                : 'bg-[#F6F8F7] dark:bg-[#162C25] text-[#4A635B] dark:text-[#9BB5AC] border-emerald-950/10 dark:border-emerald-400/15'
            }`}
          >
            {isAligned ? (
              <>
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>ئاڕاستەی قیبلە ڕێکە</span>
              </>
            ) : (
              <>
                <Compass className="w-4 h-4 shrink-0" />
                <span className="tabular-nums">
                  ئامێرەکە بسووڕێنە بەرەو {qiblaBearing}°
                </span>
              </>
            )}
          </div>

          {/* Phone Top Reference Indicator */}
          <div className="mb-2 flex flex-col items-center">
            <div
              className={`w-3 h-3 rotate-45 border-t-2 border-l-2 transition-colors ${
                isAligned
                  ? 'border-[#C59B38] dark:border-[#DFB95E]'
                  : 'border-[#0F5D46] dark:border-[#4AD1A7]'
              }`}
            />
          </div>

          {/* Compass SVG Dial */}
          <div className="relative w-64 h-64 sm:w-72 sm:h-72 select-none">
            <svg
              viewBox="0 0 300 300"
              className="w-full h-full transition-transform duration-150 ease-out"
              style={{ transform: `rotate(${dialRotation}deg)` }}
            >
              {/* Outer Ring */}
              <circle
                cx="150"
                cy="150"
                r="138"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="text-emerald-950/15 dark:text-emerald-300/20"
              />
              <circle
                cx="150"
                cy="150"
                r="116"
                fill="none"
                stroke="currentColor"
                strokeWidth="1"
                strokeDasharray="3 5"
                className="text-emerald-950/15 dark:text-emerald-300/20"
              />

              {/* Degree Ticks */}
              {Array.from({ length: 36 }).map((_, i) => {
                const deg = i * 10;
                const isCardinal = deg % 90 === 0;
                return (
                  <line
                    key={deg}
                    x1="150"
                    y1={isCardinal ? '14' : '18'}
                    x2="150"
                    y2={isCardinal ? '26' : '24'}
                    stroke="currentColor"
                    strokeWidth={isCardinal ? '2.5' : '1.2'}
                    transform={`rotate(${deg} 150 150)`}
                    className={
                      deg === 0
                        ? 'text-rose-500'
                        : 'text-emerald-950/30 dark:text-emerald-200/35'
                    }
                  />
                );
              })}

              {/* Cardinal Labels */}
              <text
                x="150"
                y="42"
                textAnchor="middle"
                className="fill-rose-500 text-[12px] font-bold"
              >
                باکوور
              </text>
              <text
                x="260"
                y="154"
                textAnchor="middle"
                className="fill-[#4A635B] dark:fill-[#9BB5AC] text-[11px] font-semibold"
              >
                ڕۆژهەڵات
              </text>
              <text
                x="150"
                y="268"
                textAnchor="middle"
                className="fill-[#4A635B] dark:fill-[#9BB5AC] text-[11px] font-semibold"
              >
                باشوور
              </text>
              <text
                x="42"
                y="154"
                textAnchor="middle"
                className="fill-[#4A635B] dark:fill-[#9BB5AC] text-[11px] font-semibold"
              >
                ڕۆژئاوا
              </text>

              {/* Qibla Needle & Kaaba Marker fixed to Qibla Bearing on Dial */}
              <g transform={`rotate(${qiblaBearing} 150 150)`}>
                {/* Needle Shaft */}
                <line
                  x1="150"
                  y1="150"
                  x2="150"
                  y2="46"
                  stroke={isAligned ? '#C59B38' : '#0F5D46'}
                  strokeWidth="4"
                  strokeLinecap="round"
                />
                {/* Opposite tail */}
                <line
                  x1="150"
                  y1="150"
                  x2="150"
                  y2="205"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  className="text-emerald-950/20 dark:text-emerald-200/20"
                />
                {/* Kaaba Icon Box */}
                <g transform="translate(136, 26)">
                  <rect
                    width="28"
                    height="28"
                    rx="7"
                    fill="#111815"
                    stroke="#DFB95E"
                    strokeWidth="2.5"
                  />
                  <line
                    x1="4"
                    y1="9"
                    x2="24"
                    y2="9"
                    stroke="#DFB95E"
                    strokeWidth="2.5"
                  />
                </g>
              </g>

              {/* Center Hub */}
              <circle
                cx="150"
                cy="150"
                r="10"
                fill={isAligned ? '#C59B38' : '#0F5D46'}
              />
              <circle cx="150" cy="150" r="4" fill="#FFFFFF" />
            </svg>
          </div>

          {/* iOS Permission Trigger */}
          {needsPermission && !permissionDenied && (
            <button
              type="button"
              onClick={handleRequestIOSCompass}
              className="mt-5 min-h-[46px] px-5 py-2.5 rounded-2xl bg-[#0F5D46] hover:bg-[#0B4635] dark:bg-[#249F7A] dark:text-[#08120F] text-white text-sm font-semibold flex items-center gap-2 transition-colors"
            >
              <Smartphone className="w-4 h-4" />
              <span>چالاککردنی هەستەوەری قیبلەنما (iPhone)</span>
            </button>
          )}

          {permissionDenied && (
            <p className="mt-4 text-xs text-rose-600 dark:text-rose-400 text-center max-w-xs">
              دەسەڵاتی هەستەوەری قیبلەنما ڕەتکرایەوە. دەتوانیت لە ڕێکخستنەکانی Safari ڕێگەی پێبدەیت.
            </p>
          )}

          {/* Desktop / Non-sensor Manual Preview Slider */}
          {!hasHardwareSensor && (
            <div className="mt-5 w-full max-w-xs pt-4 border-t border-emerald-950/10 dark:border-emerald-400/10">
              <div className="flex items-center justify-between text-xs text-[#4A635B] dark:text-[#9BB5AC] mb-2">
                <span>تاقیکردنەوەی گۆشەی ئامێر</span>
                <span className="tabular-nums font-semibold">{Math.round(heading)}°</span>
              </div>
              <input
                type="range"
                min={0}
                max={359}
                value={Math.round(heading)}
                onChange={(e) => setHeading(Number(e.target.value))}
                aria-label="تاقیکردنەوەی گۆشەی قیبلەنما"
                className="w-full accent-[#0F5D46] dark:accent-[#249F7A]"
              />
            </div>
          )}
        </section>

        {/* Details & Calibration Guide */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-3xl bg-white dark:bg-[#10211C] border border-emerald-950/10 dark:border-emerald-400/15 p-5 space-y-4">
            <h3 className="text-base font-bold text-[#0E1F1A] dark:text-[#EDF4F1]">
              وردەکاری ئاڕاستە
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-[#F6F8F7] dark:bg-[#162C25] p-3.5">
                <p className="text-xs text-[#4A635B] dark:text-[#9BB5AC]">
                  گۆشەی کەعبەی پیرۆز
                </p>
                <p className="mt-1 text-2xl font-extrabold text-[#0F5D46] dark:text-[#DFB95E] tabular-nums">
                  {qiblaBearing}°
                </p>
              </div>
              <div className="rounded-2xl bg-[#F6F8F7] dark:bg-[#162C25] p-3.5">
                <p className="text-xs text-[#4A635B] dark:text-[#9BB5AC]">
                  دووری تا مەککە
                </p>
                <p className="mt-1 text-2xl font-extrabold text-[#0E1F1A] dark:text-[#EDF4F1] tabular-nums">
                  {qiblaDistanceKm.toLocaleString('en-US')}{' '}
                  <span className="text-xs font-medium">کم</span>
                </p>
              </div>
            </div>
            <div className="rounded-2xl bg-[#F6F8F7] dark:bg-[#162C25] p-3.5 flex items-center justify-between">
              <span className="text-xs text-[#4A635B] dark:text-[#9BB5AC]">
                گۆشەی ماوە بۆ ڕێکبوون
              </span>
              <span className="text-sm font-bold text-[#0E1F1A] dark:text-[#EDF4F1] tabular-nums">
                {Math.round(kaabaRelativeAngle)}°
              </span>
            </div>
          </div>

          <div className="rounded-3xl bg-white dark:bg-[#10211C] border border-emerald-950/10 dark:border-emerald-400/15 p-5">
            <div className="flex items-start gap-3">
              <Info className="w-5 h-5 text-[#0F5D46] dark:text-[#4AD1A7] shrink-0 mt-0.5" />
              <div className="space-y-1.5 text-xs sm:text-sm text-[#4A635B] dark:text-[#9BB5AC] leading-relaxed">
                <p className="font-bold text-[#0E1F1A] dark:text-[#EDF4F1]">
                  ڕێنمایی وردی قیبلەنما
                </p>
                <p>
                  بۆ ئەنجامێکی تەواو، ئایفۆنەکەت بە شێوەی تەخت بگرە و لە موگناتیس و ئاسن دووری بخەرەوە. ئەگەر پێویست بوو بە شێوەی ژمارە ٨ لە هەوادا بیسووڕێنە بۆ ڕێکخستنی هەستەوەرەکە.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
