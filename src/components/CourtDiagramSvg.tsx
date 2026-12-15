import React, { useState } from 'react';
import { ArrowUpDown, Eye } from 'lucide-react';
import { BadmintonMatch } from '../types/badminton';
import { getServiceBoxSide } from '../utils/scoring';

interface CourtDiagramSvgProps {
  match: BadmintonMatch;
}

type CourtCameraAngle = 'overhead' | 'umpire' | 'baseline';

export const CourtDiagramSvg: React.FC<CourtDiagramSvgProps> = ({ match }) => {
  const [cameraAngle, setCameraAngle] = useState<CourtCameraAngle>('overhead');
  const [isFlipped, setIsFlipped] = useState<boolean>(false);

  const currentSet = match.sets[match.currentSetIndex] ?? { a: 0, b: 0 };
  const serverScore = match.server === 'A' ? currentSet.a : currentSet.b;
  const serviceBox = getServiceBoxSide(serverScore);
  const isDoubles = match.discipline.includes('Doubles');

  // Determine top vs bottom sides depending on Flip Ends toggle
  const topSide = isFlipped ? match.sideB : match.sideA;
  const bottomSide = isFlipped ? match.sideA : match.sideB;
  const serverAtTop = isFlipped ? match.server === 'B' : match.server === 'A';

  const getServiceBoxRect = () => {
    if (serverAtTop) {
      const x = serviceBox === 'RIGHT' ? 26 : 130;
      return { x, y: 40, width: 104, height: 112 };
    }
    const x = serviceBox === 'RIGHT' ? 130 : 26;
    return { x, y: 248, width: 104, height: 112 };
  };

  const activeBox = getServiceBoxRect();
  const serverOriginX = activeBox.x + activeBox.width / 2;
  const serverOriginY = activeBox.y + activeBox.height / 2;

  const latestRally = match.rallies[0];

  const getLandingCoords = (rally: (typeof match.rallies)[number]) => {
    const winnerAtTop = isFlipped
      ? rally.winnerSide === 'B'
      : rally.winnerSide === 'A';
    const cx = 24 + (rally.courtZone.y / 100) * 212;
    const cy = winnerAtTop
      ? 212 + ((rally.courtZone.x - 50) / 50) * 150
      : 32 + (rally.courtZone.x / 50) * 150;
    return {
      x: Math.max(24, Math.min(236, cx)),
      y: Math.max(30, Math.min(370, cy)),
    };
  };

  const latestCoords = latestRally ? getLandingCoords(latestRally) : null;

  return (
    <div className="flex flex-col h-full justify-between bg-[#0E1A14] text-white p-5">
      {/* Header + Camera Angle Switcher */}
      <div className="space-y-2.5 mb-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#9EB0A6]">
              {match.court} · {isDoubles ? 'Doubles Lines' : 'Singles Lines'}
            </p>
            <p className="text-sm font-semibold text-white truncate">
              Active Server: {match.server === 'A' ? match.sideA.shortName : match.sideB.shortName} ({serviceBox === 'RIGHT' ? 'Right Box' : 'Left Box'})
            </p>
          </div>
          <span className="font-mono text-xs tabular-nums text-[#BEF264] shrink-0">
            {match.rallies.length} Rallies
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1 bg-white/5 p-0.5 rounded-md">
            {(
              [
                { id: 'overhead', label: 'Top-Down' },
                { id: 'umpire', label: 'Umpire Chair' },
                { id: 'baseline', label: 'Baseline Cam' },
              ] as { id: CourtCameraAngle; label: string }[]
            ).map((cam) => (
              <button
                key={cam.id}
                type="button"
                onClick={() => setCameraAngle(cam.id)}
                className={`px-2 py-1 text-[11px] font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                  cameraAngle === cam.id
                    ? 'bg-[#0F7652] text-white'
                    : 'text-[#9EB0A6] hover:text-white'
                }`}
              >
                {cam.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setIsFlipped((v) => !v)}
            title="Flip near/far court ends"
            className="px-2.5 py-1 rounded-md border border-white/15 bg-white/5 hover:border-[#BEF264]/60 text-[11px] font-semibold text-[#C8D3CD] hover:text-white inline-flex items-center gap-1 transition-colors cursor-pointer"
          >
            <ArrowUpDown className="w-3 h-3 text-[#BEF264]" aria-hidden="true" />
            <span>Flip Ends</span>
          </button>
        </div>
      </div>

      {/* Court Canvas by Viewing Perspective */}
      <div className="flex-1 flex items-center justify-center min-h-[250px] overflow-hidden">
        {cameraAngle === 'overhead' && (
          <svg
            viewBox="0 0 260 400"
            className="w-full max-w-[225px] h-auto select-none"
            role="img"
            aria-label="Top-down badminton court showing active service box and shuttle flight path"
          >
            <rect x="0" y="0" width="260" height="400" rx="6" fill="#0B3B2B" />
            <rect x="14" y="20" width="232" height="360" fill="#0F6B4B" stroke="#E2EFE8" strokeWidth="2" />

            <rect
              x={activeBox.x}
              y={activeBox.y}
              width={activeBox.width}
              height={activeBox.height}
              fill="#84CC16"
              fillOpacity="0.24"
            />

            <line x1="26" y1="20" x2="26" y2="380" stroke="#E2EFE8" strokeWidth="1.5" />
            <line x1="234" y1="20" x2="234" y2="380" stroke="#E2EFE8" strokeWidth="1.5" />
            <line x1="14" y1="40" x2="246" y2="40" stroke="#E2EFE8" strokeWidth="1.5" />
            <line x1="14" y1="360" x2="246" y2="360" stroke="#E2EFE8" strokeWidth="1.5" />
            <line x1="14" y1="152" x2="246" y2="152" stroke="#E2EFE8" strokeWidth="1.5" />
            <line x1="14" y1="248" x2="246" y2="248" stroke="#E2EFE8" strokeWidth="1.5" />
            <line x1="130" y1="20" x2="130" y2="152" stroke="#E2EFE8" strokeWidth="1.5" />
            <line x1="130" y1="248" x2="130" y2="380" stroke="#E2EFE8" strokeWidth="1.5" />

            {/* Center Net */}
            <line x1="6" y1="200" x2="254" y2="200" stroke="#FFFFFF" strokeWidth="3" />
            <circle cx="8" cy="200" r="3" fill="#CBD5E1" />
            <circle cx="252" cy="200" r="3" fill="#CBD5E1" />

            <text x="130" y="13" textAnchor="middle" fill="#A7C4B5" fontSize="9" fontWeight="600">
              {topSide.shortName.toUpperCase()} ({topSide.country})
            </text>
            <text x="130" y="395" textAnchor="middle" fill="#A7C4B5" fontSize="9" fontWeight="600">
              {bottomSide.shortName.toUpperCase()} ({bottomSide.country})
            </text>

            {/* Shuttle Flight Arc from Server Box to Latest Landing */}
            {latestCoords && (
              <path
                d={`M ${serverOriginX} ${serverOriginY} Q ${(serverOriginX + latestCoords.x) / 2 + 18} ${(serverOriginY + latestCoords.y) / 2} ${latestCoords.x} ${latestCoords.y}`}
                fill="none"
                stroke="#BEF264"
                strokeWidth="1.8"
                strokeDasharray="4 3"
                strokeOpacity="0.85"
              />
            )}

            {match.rallies.slice(0, 6).map((rally, idx) => {
              const { x, y } = getLandingCoords(rally);
              const isLatest = idx === 0;
              return (
                <g key={rally.id}>
                  <circle
                    cx={x}
                    cy={y}
                    r={isLatest ? 7 : 4}
                    fill={isLatest ? '#BEF264' : '#FFFFFF'}
                    fillOpacity={isLatest ? 0.95 : 0.45}
                    stroke="#0E1A14"
                    strokeWidth="1.2"
                  />
                  {isLatest && (
                    <text x={x} y={y + 3} textAnchor="middle" fill="#0E1A14" fontSize="8" fontWeight="700">
                      1
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        )}

        {cameraAngle === 'umpire' && (
          <svg
            viewBox="0 0 340 240"
            className="w-full max-w-[320px] h-auto select-none"
            role="img"
            aria-label="Side umpire chair perspective view across the badminton net"
          >
            {/* Arena Mat */}
            <rect x="0" y="0" width="340" height="240" rx="8" fill="#0B3B2B" />
            {/* Perspective Trapezoid Court Looking Across From Umpire Chair */}
            <polygon
              points="46,66 294,66 322,196 18,196"
              fill="#0F6B4B"
              stroke="#E2EFE8"
              strokeWidth="2"
            />
            {/* Short Service Lines */}
            <line x1="142" y1="66" x2="132" y2="196" stroke="#E2EFE8" strokeWidth="1.4" />
            <line x1="198" y1="66" x2="208" y2="196" stroke="#E2EFE8" strokeWidth="1.4" />
            {/* Center Service Line */}
            <line x1="34" y1="126" x2="137" y2="126" stroke="#E2EFE8" strokeWidth="1.4" />
            <line x1="203" y1="126" x2="306" y2="126" stroke="#E2EFE8" strokeWidth="1.4" />
            {/* Singles Sidelines */}
            <line x1="42" y1="78" x2="298" y2="78" stroke="#E2EFE8" strokeWidth="1.2" strokeOpacity="0.85" />
            <line x1="22" y1="182" x2="318" y2="182" stroke="#E2EFE8" strokeWidth="1.2" strokeOpacity="0.85" />

            {/* Highlighted Active Half */}
            <polygon
              points={
                serverAtTop
                  ? '46,66 170,66 170,196 18,196'
                  : '170,66 294,66 322,196 170,196'
              }
              fill="#84CC16"
              fillOpacity="0.16"
            />

            {/* Net Mesh & Top Tape (3D Standing Net in Center) */}
            <line x1="170" y1="38" x2="170" y2="204" stroke="#FFFFFF" strokeWidth="2.5" />
            <rect x="167" y="42" width="6" height="62" fill="#FFFFFF" fillOpacity="0.22" stroke="#FFFFFF" strokeWidth="1" />
            <circle cx="170" cy="36" r="3" fill="#CBD5E1" />

            {/* Shuttle Arc Over Net */}
            {latestRally && (
              <>
                <path
                  d={
                    serverAtTop
                      ? 'M 92 130 Q 170 20 264 148'
                      : 'M 250 130 Q 170 20 76 148'
                  }
                  fill="none"
                  stroke="#BEF264"
                  strokeWidth="2"
                  strokeDasharray="4 3"
                />
                <circle
                  cx={serverAtTop ? 264 : 76}
                  cy={148}
                  r="6"
                  fill="#BEF264"
                  stroke="#0E1A14"
                  strokeWidth="1.5"
                />
              </>
            )}

            {/* Labels */}
            <text x="88" y="54" textAnchor="middle" fill="#A7C4B5" fontSize="10" fontWeight="700">
              {topSide.shortName}
            </text>
            <text x="252" y="54" textAnchor="middle" fill="#A7C4B5" fontSize="10" fontWeight="700">
              {bottomSide.shortName}
            </text>
            <text x="170" y="222" textAnchor="middle" fill="#BEF264" fontSize="9" fontWeight="600">
              UMPIRE CHAIR VANTAGE · NET 1.55M
            </text>
          </svg>
        )}

        {cameraAngle === 'baseline' && (
          <svg
            viewBox="0 0 320 250"
            className="w-full max-w-[300px] h-auto select-none"
            role="img"
            aria-label="Broadcast baseline camera view looking down the badminton court"
          >
            <rect x="0" y="0" width="320" height="250" rx="8" fill="#0B3B2B" />
            {/* Trapezoid Court from Near Baseline Looking Toward Far Baseline */}
            <polygon
              points="86,44 234,44 294,218 26,218"
              fill="#0F6B4B"
              stroke="#E2EFE8"
              strokeWidth="2"
            />
            {/* Singles Inner Sidelines */}
            <line x1="96" y1="44" x2="44" y2="218" stroke="#E2EFE8" strokeWidth="1.3" />
            <line x1="224" y1="44" x2="276" y2="218" stroke="#E2EFE8" strokeWidth="1.3" />
            {/* Short Service Lines */}
            <line x1="68" y1="100" x2="252" y2="100" stroke="#E2EFE8" strokeWidth="1.4" />
            <line x1="52" y1="150" x2="268" y2="150" stroke="#E2EFE8" strokeWidth="1.4" />
            {/* Center Service Line */}
            <line x1="160" y1="44" x2="160" y2="100" stroke="#E2EFE8" strokeWidth="1.4" />
            <line x1="160" y1="150" x2="160" y2="218" stroke="#E2EFE8" strokeWidth="1.4" />

            {/* Highlight Active Service Zone */}
            <polygon
              points={
                serverAtTop
                  ? serviceBox === 'RIGHT'
                    ? '96,44 160,44 160,100 76,100'
                    : '160,44 224,44 244,100 160,100'
                  : serviceBox === 'RIGHT'
                  ? '160,150 268,150 276,218 160,218'
                  : '52,150 160,150 160,218 44,218'
              }
              fill="#84CC16"
              fillOpacity="0.25"
            />

            {/* Elevated Broadcast Net Across Mid-Court */}
            <rect x="44" y="108" width="232" height="18" fill="#FFFFFF" fillOpacity="0.16" stroke="#FFFFFF" strokeWidth="1.5" />
            <line x1="44" y1="108" x2="276" y2="108" stroke="#FFFFFF" strokeWidth="2.5" />

            {/* Shuttle Trajectory */}
            {latestRally && (
              <>
                <path
                  d={
                    serverAtTop
                      ? 'M 134 72 Q 180 42 206 186'
                      : 'M 206 184 Q 140 48 124 72'
                  }
                  fill="none"
                  stroke="#BEF264"
                  strokeWidth="2"
                  strokeDasharray="4 3"
                />
                <circle
                  cx={serverAtTop ? 206 : 124}
                  cy={serverAtTop ? 186 : 72}
                  r="6"
                  fill="#BEF264"
                  stroke="#0E1A14"
                  strokeWidth="1.5"
                />
              </>
            )}

            <text x="160" y="28" textAnchor="middle" fill="#A7C4B5" fontSize="10" fontWeight="700">
              FAR COURT · {topSide.shortName.toUpperCase()}
            </text>
            <text x="160" y="238" textAnchor="middle" fill="#BEF264" fontSize="10" fontWeight="700">
              NEAR BASELINE · {bottomSide.shortName.toUpperCase()}
            </text>
          </svg>
        )}
      </div>

      {/* Latest Shot Telemetry Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#9EB0A6] pt-3 border-t border-white/10">
        <span className="inline-flex items-center gap-1.5">
          <Eye className="w-3.5 h-3.5 text-[#BEF264]" aria-hidden="true" />
          <span>
            {latestRally
              ? `Last Shot: ${latestRally.shotType}${latestRally.speedKmh ? ` · ${latestRally.speedKmh} km/h` : ''}`
              : 'Active service court highlighted'}
          </span>
        </span>
        <span className="font-mono text-[11px] text-[#BEF264]">
          {cameraAngle === 'overhead'
            ? 'Overhead Map'
            : cameraAngle === 'umpire'
            ? 'Umpire Vantage'
            : 'Baseline Broadcast'}
        </span>
      </div>
    </div>
  );
};
