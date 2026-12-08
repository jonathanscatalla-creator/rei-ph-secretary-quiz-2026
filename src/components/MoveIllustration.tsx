"use client";

import React from "react";
import { MoveNumber } from "@/lib/quiz-data";

interface MoveIllustrationProps {
  moveNumber: MoveNumber;
  className?: string;
}

export function MoveIllustration({
  moveNumber,
  className = "w-full h-auto",
}: MoveIllustrationProps) {
  switch (moveNumber) {
    case 1:
      // Move 1: Press conference podium with microphones and flashing cameras
      return (
        <svg
          viewBox="0 0 360 200"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
          role="img"
          aria-label="Press conference podium with microphones and flashing cameras"
        >
          <rect width="360" height="200" rx="16" fill="#F6EFE3" />
          {/* Backdrop drapery lines */}
          <rect x="34" y="22" width="292" height="118" rx="10" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
          <line x1="90" y1="22" x2="90" y2="140" stroke="#F1E8DA" strokeWidth="2" />
          <line x1="150" y1="22" x2="150" y2="140" stroke="#F1E8DA" strokeWidth="2" />
          <line x1="210" y1="22" x2="210" y2="140" stroke="#F1E8DA" strokeWidth="2" />
          <line x1="270" y1="22" x2="270" y2="140" stroke="#F1E8DA" strokeWidth="2" />
          {/* DOE Crest on backdrop */}
          <circle cx="180" cy="64" r="20" fill="#FDF8F0" stroke="#A67A41" strokeWidth="2" />
          <path d="M180 51L183 61H174L180 77L178 65H186L180 51Z" fill="#A67A41" />
          {/* Camera flashes */}
          <g stroke="#004FFF" strokeWidth="2" strokeLinecap="round">
            <line x1="68" y1="48" x2="68" y2="36" />
            <line x1="68" y1="68" x2="68" y2="76" />
            <line x1="56" y1="58" x2="48" y2="58" />
            <line x1="80" y1="58" x2="88" y2="58" />
            <circle cx="68" cy="58" r="4" fill="#004FFF" />
          </g>
          <g stroke="#006D77" strokeWidth="2" strokeLinecap="round">
            <line x1="292" y1="52" x2="292" y2="42" />
            <line x1="292" y1="70" x2="292" y2="78" />
            <line x1="281" y1="61" x2="273" y2="61" />
            <line x1="303" y1="61" x2="311" y2="61" />
            <circle cx="292" cy="61" r="3.5" fill="#006D77" />
          </g>
          {/* Press Podium */}
          <path d="M132 106H228L220 182H140L132 106Z" fill="#192B41" />
          <rect x="124" y="98" width="112" height="12" rx="4" fill="#2A425E" />
          <rect x="162" y="128" width="36" height="24" rx="4" fill="#FDF8F0" fillOpacity="0.14" stroke="#A67A41" strokeWidth="1.5" />
          {/* Cluster of microphones */}
          <path d="M154 98C154 84 164 80 172 80" stroke="#192B41" strokeWidth="2.5" strokeLinecap="round" />
          <ellipse cx="174" cy="80" rx="5" ry="4" fill="#192B41" />
          <path d="M206 98C206 84 196 80 188 80" stroke="#192B41" strokeWidth="2.5" strokeLinecap="round" />
          <ellipse cx="186" cy="80" rx="5" ry="4" fill="#192B41" />
          {/* Reporter boom mics from left and right */}
          <line x1="34" y1="154" x2="112" y2="118" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
          <rect x="104" y="109" width="16" height="11" rx="3" transform="rotate(-24 104 109)" fill="#004FFF" />
          <line x1="326" y1="158" x2="250" y2="120" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
          <rect x="241" y="112" width="16" height="11" rx="3" transform="rotate(24 241 112)" fill="#006D77" />
          {/* Foreground camera silhouettes */}
          <rect x="44" y="156" width="38" height="26" rx="6" fill="#192B41" />
          <circle cx="63" cy="169" r="7" fill="#FDF8F0" stroke="#475569" strokeWidth="2" />
          <rect x="278" y="156" width="38" height="26" rx="6" fill="#192B41" />
          <circle cx="297" cy="169" r="7" fill="#FDF8F0" stroke="#475569" strokeWidth="2" />
        </svg>
      );

    case 2:
      // Move 2: Nighttime city skyline with glowing smartphone alert and power grid lines
      return (
        <svg
          viewBox="0 0 360 200"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
          role="img"
          aria-label="Nighttime city skyline with glowing smartphone alert and power grid lines"
        >
          <rect width="360" height="200" rx="16" fill="#192B41" />
          {/* Stars & crescent */}
          <circle cx="52" cy="36" r="2" fill="#FDF8F0" fillOpacity="0.6" />
          <circle cx="112" cy="28" r="1.5" fill="#FDF8F0" fillOpacity="0.5" />
          <circle cx="242" cy="32" r="2" fill="#FDF8F0" fillOpacity="0.6" />
          <circle cx="308" cy="44" r="1.5" fill="#FDF8F0" fillOpacity="0.5" />
          {/* Power transmission towers & grid lines */}
          <path d="M24 148L44 82L64 148M32 108H56M28 128H60" stroke="#475569" strokeWidth="2" strokeLinejoin="round" />
          <path d="M296 148L316 82L336 148M304 108H328M300 128H332" stroke="#475569" strokeWidth="2" strokeLinejoin="round" />
          <path d="M44 92Q180 122 316 92" stroke="#A67A41" strokeWidth="1.5" strokeDasharray="4 4" />
          <path d="M44 108Q180 136 316 108" stroke="#006D77" strokeWidth="1.5" strokeOpacity="0.8" />
          {/* City skyline silhouettes */}
          <rect x="18" y="138" width="38" height="62" fill="#101E2E" />
          <rect x="64" y="114" width="44" height="86" fill="#223854" />
          <rect x="114" y="128" width="34" height="72" fill="#101E2E" />
          <rect x="214" y="120" width="42" height="80" fill="#223854" />
          <rect x="262" y="136" width="34" height="64" fill="#101E2E" />
          <rect x="302" y="144" width="42" height="56" fill="#223854" />
          {/* Sparse glowing windows */}
          <rect x="74" y="126" width="6" height="6" rx="1" fill="#A67A41" />
          <rect x="88" y="126" width="6" height="6" rx="1" fill="#FDF8F0" fillOpacity="0.4" />
          <rect x="74" y="140" width="6" height="6" rx="1" fill="#FDF8F0" fillOpacity="0.3" />
          <rect x="226" y="132" width="6" height="6" rx="1" fill="#A67A41" />
          <rect x="240" y="146" width="6" height="6" rx="1" fill="#FDF8F0" fillOpacity="0.35" />
          {/* Glowing smartphone in center foreground */}
          <circle cx="180" cy="112" r="56" fill="#004FFF" fillOpacity="0.16" />
          <rect x="144" y="48" width="72" height="128" rx="14" fill="#0F1C2B" stroke="#E2E8F0" strokeWidth="2" />
          <rect x="151" y="60" width="58" height="100" rx="8" fill="#FDF8F0" />
          {/* 2:00 AM alert banner on phone */}
          <text x="180" y="79" textAnchor="middle" fill="#192B41" fontSize="11" fontWeight="700" fontFamily="sans-serif">
            02:00 AM
          </text>
          <rect x="157" y="88" width="46" height="32" rx="6" fill="#A67A41" fillOpacity="0.16" stroke="#A67A41" strokeWidth="1.5" />
          <path d="M180 94L187 107H173L180 94Z" fill="#A67A41" />
          <rect x="157" y="127" width="46" height="8" rx="3" fill="#CBD5E1" />
          <rect x="163" y="140" width="34" height="8" rx="3" fill="#004FFF" />
          {/* Signal rings */}
          <path d="M224 72C232 78 232 90 224 96" stroke="#A67A41" strokeWidth="2" strokeLinecap="round" />
          <path d="M136 72C128 78 128 90 136 96" stroke="#A67A41" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 3:
      // Move 3: Senate committee hearing chamber with a contested map on an easel
      return (
        <svg
          viewBox="0 0 360 200"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
          role="img"
          aria-label="Senate committee hearing chamber with a contested map on an easel"
        >
          <rect width="360" height="200" rx="16" fill="#F6EFE3" />
          {/* Chamber architectural columns */}
          <rect x="28" y="18" width="18" height="122" rx="3" fill="#EAE0CF" />
          <rect x="314" y="18" width="18" height="122" rx="3" fill="#EAE0CF" />
          <line x1="24" y1="140" x2="336" y2="140" stroke="#D9CEBC" strokeWidth="2" />
          {/* Raised Senate dais on left */}
          <path d="M46 116H172L166 174H52L46 116Z" fill="#192B41" />
          <rect x="42" y="110" width="134" height="10" rx="3" fill="#2A425E" />
          {/* Gavel on dais */}
          <rect x="92" y="99" width="24" height="9" rx="3" fill="#A67A41" />
          <line x1="104" y1="104" x2="128" y2="110" stroke="#A67A41" strokeWidth="3" strokeLinecap="round" />
          {/* Witness table mic */}
          <path d="M74 110C74 98 80 94 86 94" stroke="#475569" strokeWidth="2" strokeLinecap="round" />
          <circle cx="88" cy="94" r="3" fill="#192B41" />
          {/* Easel with contested map on right */}
          <line x1="246" y1="40" x2="212" y2="180" stroke="#A67A41" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="254" y1="40" x2="288" y2="180" stroke="#A67A41" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="250" y1="40" x2="250" y2="174" stroke="#8C6432" strokeWidth="3" strokeLinecap="round" />
          {/* Map board */}
          <rect x="196" y="34" width="108" height="86" rx="8" fill="#FFFFFF" stroke="#192B41" strokeWidth="2" />
          {/* Map coastal + ancestral domain + project overlap */}
          <path d="M206 106C218 88 232 94 246 78C260 62 276 68 294 52V112H206V106Z" fill="#006D77" fillOpacity="0.16" />
          <circle cx="246" cy="76" r="18" fill="#A67A41" fillOpacity="0.22" stroke="#A67A41" strokeWidth="1.5" strokeDasharray="3 3" />
          <rect x="242" y="64" width="26" height="22" rx="4" fill="#004FFF" fillOpacity="0.18" stroke="#004FFF" strokeWidth="1.5" />
          {/* Pin marker */}
          <circle cx="252" cy="75" r="4" fill="#192B41" />
          <line x1="210" y1="48" x2="236" y2="48" stroke="#CBD5E1" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="210" y1="56" x2="228" y2="56" stroke="#E2E8F0" strokeWidth="2.5" strokeLinecap="round" />
          {/* LIVE TV badge */}
          <rect x="52" y="34" width="58" height="22" rx="11" fill="#192B41" />
          <circle cx="65" cy="45" r="3.5" fill="#A67A41" />
          <text x="74" y="49" fill="#FFFFFF" fontSize="9.5" fontWeight="700" fontFamily="sans-serif">
            HEARING
          </text>
        </svg>
      );

    case 4:
      // Move 4: Executive boardroom table with a single strategic blueprint folder
      return (
        <svg
          viewBox="0 0 360 200"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
          role="img"
          aria-label="Executive boardroom table with a single strategic blueprint folder"
        >
          <rect width="360" height="200" rx="16" fill="#F6EFE3" />
          {/* Tall Malacañang arched windows in background */}
          <path d="M74 106V46C74 34 84 26 96 26C108 26 118 34 118 46V106H74Z" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
          <path d="M158 106V46C158 34 168 26 180 26C192 26 202 34 202 46V106H158Z" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
          <path d="M242 106V46C242 34 252 26 264 26C276 26 286 34 286 46V106H242Z" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
          {/* Executive boardroom table perspective */}
          <path d="M36 178L76 112H284L324 178H36Z" fill="#192B41" />
          <path d="M46 172L82 118H278L314 172H46Z" fill="#223854" />
          {/* 15-minute clock pill */}
          <rect x="256" y="34" width="66" height="24" rx="12" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
          <circle cx="270" cy="46" r="5" stroke="#192B41" strokeWidth="1.5" />
          <path d="M270 43V46L272.5 47.5" stroke="#192B41" strokeWidth="1.5" strokeLinecap="round" />
          <text x="280" y="50" fill="#192B41" fontSize="9.5" fontWeight="700" fontFamily="sans-serif">
            15 MIN
          </text>
          {/* Single Strategic Blueprint Folder on table */}
          <path d="M124 128L134 114H174L180 120H234L244 162H116L124 128Z" fill="#FDF8F0" stroke="#A67A41" strokeWidth="2" />
          {/* Blueprint sheet peeking out */}
          <rect x="136" y="126" width="88" height="26" rx="3" fill="#004FFF" fillOpacity="0.1" stroke="#004FFF" strokeWidth="1.5" />
          <line x1="146" y1="135" x2="186" y2="135" stroke="#004FFF" strokeWidth="2" strokeLinecap="round" />
          <line x1="146" y1="143" x2="210" y2="143" stroke="#006D77" strokeWidth="2" strokeLinecap="round" />
          <circle cx="208" cy="135" r="4" fill="#A67A41" />
          {/* Coffee cup beside folder */}
          <ellipse cx="268" cy="148" rx="12" ry="6" fill="#FDF8F0" />
          <rect x="260" y="136" width="16" height="12" rx="3" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
        </svg>
      );

    case 5:
      // Move 5: Wooden desk at sunset with a handwritten letter and fountain pen
      return (
        <svg
          viewBox="0 0 360 200"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
          role="img"
          aria-label="Wooden desk at sunset with a handwritten letter and fountain pen"
        >
          <rect width="360" height="200" rx="16" fill="#F8ECE0" />
          {/* Warm sunset glow through window */}
          <circle cx="286" cy="54" r="34" fill="#A67A41" fillOpacity="0.22" />
          <circle cx="286" cy="54" r="20" fill="#A67A41" fillOpacity="0.45" />
          {/* Window sill line */}
          <line x1="24" y1="106" x2="336" y2="106" stroke="#E4D0B2" strokeWidth="2" />
          {/* Wooden desk surface */}
          <path d="M18 186L48 110H312L342 186H18Z" fill="#A67A41" fillOpacity="0.24" stroke="#A67A41" strokeWidth="1.5" />
          {/* Slightly pulled open top desk drawer hint */}
          <rect x="116" y="172" width="128" height="14" rx="3" fill="#192B41" />
          <rect x="166" y="177" width="28" height="4" rx="2" fill="#A67A41" />
          {/* Handwritten memo letter */}
          <rect x="96" y="64" width="142" height="100" rx="6" fill="#FFFFFF" stroke="#192B41" strokeWidth="2" />
          {/* Memo header bar */}
          <line x1="114" y1="84" x2="170" y2="84" stroke="#192B41" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="114" y1="98" x2="218" y2="98" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
          <line x1="114" y1="110" x2="212" y2="110" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
          <line x1="114" y1="122" x2="196" y2="122" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
          {/* Signature flourish */}
          <path d="M114 144C126 134 132 150 144 140C152 134 158 146 170 142" stroke="#006D77" strokeWidth="2.2" strokeLinecap="round" />
          {/* Wax/seal stamp */}
          <circle cx="212" cy="142" r="10" fill="#A67A41" fillOpacity="0.2" stroke="#A67A41" strokeWidth="1.5" />
          <circle cx="212" cy="142" r="4" fill="#A67A41" />
          {/* Fountain pen resting diagonally */}
          <g transform="rotate(-28 242 132)">
            <rect x="206" y="128" width="76" height="9" rx="4.5" fill="#192B41" />
            <path d="M206 132.5L193 132.5L206 128V137L193 132.5Z" fill="#A67A41" />
            <rect x="242" y="128" width="5" height="9" fill="#A67A41" />
          </g>
        </svg>
      );
  }
}
