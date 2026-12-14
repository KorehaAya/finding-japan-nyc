// Original illustrations from the approved First use & search preview.
const navy = "#233f61";
const red = "#c53720";
const pink = "#f4b8b2";
const green = "#235541";
const paper = "#fffdf7";

function Blossom({ x, y, size = 1 }: { x: number; y: number; size?: number }) {
  return <g transform={`translate(${x} ${y}) scale(${size}) rotate(13)`}>
    {[0, 72, 144, 216, 288].map(a => <path key={a} transform={`rotate(${a})`}
      fill={pink} d="M0 1Q-13-9-5-18L0-14 5-18Q13-9 0 1" />)}
    <circle r="3.5" fill="#be473b" />
  </g>;
}

function Sky() {
  return <>
    <circle cx="180" cy="155" r="141" fill="#f1e7cf" />
    <circle cx="222" cy="94" r="69" fill="#da5238" />
    <path fill={paper} d="M19 113h72q12 0 12-7t-12-7H72q-15-11 1-16h37q12 0 12-7t-12-7H86q-8-7 2-10h81q13 5 0 11h-12q-10 4 0 10h44q15 6 0 13h-48q-13 7 0 12h24q14 9 0 14H19Z" />
    <path fill="none" stroke={navy} strokeWidth="2.2" strokeLinecap="round" d="M85 42q10-1 13 6 5-8 14-9m-44 19q6 0 10 4 4-6 10-6" />
  </>;
}

export function Village() {
  return <svg viewBox="0 0 360 322" className="welcome-art" aria-hidden="true">
    <Sky />
    <path fill="#bac8c1" d="M32 213V132h27v25h19v-41h15v36h23v-27h29v15h14v12h18v-38h16V86h15v48h20v-13h26v20h22v-26h14v-12h18v28h14v82Z" />
    <path fill="#63838a" d="M49 210v-53h26v-19h16v49h15v-36h17V98h7V77h6V65h4V40h3v25h4v12h7v21h6v77h8v-42h21v25h24v-18h23v59Z" />
    {[129,137,145,153].map(x=><path key={x} d={`M${x} 103v59`} stroke="#e9e5cf" strokeWidth="2" />)}
    <path fill="#f1d3ab" d="M21 274h312v9H21Z" />
    <path fill={green} d="M29 238q-25-6-8-28 4-16 21-14-3-22 16-30 26-9 35 12 20-5 27 20l3 40Z" />
    <path fill={paper} stroke={navy} strokeWidth="3" d="M104 167h181v109H104Z" />
    <path fill={navy} d="M94 162h204v9H94zM116 176h43v100h-43zM177 175h98v101h-98z" />
    {[185,214,243].map(x=><g key={x}>
      <rect x={x} y="185" width="23" height="85" fill="#d9b980" />
      <path d={`M${x+11} 185v85m-11-53h23m-23 23h23`} stroke={navy} strokeWidth="2.5" />
    </g>)}
    <path fill={navy} d="M107 124q81 7 174 0l23 35q-116 11-220 0Z" />
    {[...Array(16)].map((_,i)=><path key={i} stroke="#75909d" strokeWidth="2" d={`M${113+i*10.8} 132l${(i-7.5)*1.7} 22`} />)}
    <path fill={red} d="M97 173h68v40q-11 5-21 0v-31h-2v31q-11 5-21 0v-31h-2v31q-11 5-22 0ZM271 172h19v103h-19z" />
    <path d="M72 167v32" stroke={navy} strokeWidth="3" />
    <rect x="64" y="193" width="16" height="63" rx="4" fill={navy} />
    <rect x="51" y="199" width="42" height="51" rx="19" fill={red} />
    <path d="M54 209h36m-39 9h42m-42 10h42m-40 10h38" stroke="#ed8268" strokeWidth="2" />
    <path d="M21 146Q85 88 119 100m-80 31 31-64m-7 18 38-14" fill="none" stroke="#785143" strokeWidth="5" strokeLinecap="round" />
    <Blossom x={47} y={108} size={1.4}/><Blossom x={91} y={72}/><Blossom x={83} y={106} size={1.1}/>
    <Blossom x={117} y={97} size={.64}/><Blossom x={63} y={77} size={.85}/>
    <path fill={green} d="M284 259q-13-14 4-27-4-16 11-22 14-6 22 9 20 5 9 24 5 15-11 16Z" />
    <path fill={red} d="M286 254h41l-6 24h-29Z" />
    <path stroke={navy} strokeWidth="3" strokeLinecap="round" d="M19 278h321m-216 11h66m-22 9h77" />
    <Blossom x={270} y={291} size={.62} />
  </svg>;
}

export function Tea() {
  return <svg viewBox="0 0 360 322" className="welcome-art" aria-hidden="true">
    <circle cx="181" cy="158" r="141" fill="#e3ebda" />
    <ellipse cx="187" cy="262" rx="154" ry="20" fill="#c1cdb9" />
    <path d="M222 220q55-60 91-141m-54 77 57-14" stroke={green} fill="none" strokeWidth="3" />
    <path fill="#55835b" d="M289 127q-15-68 41-83-1 47-41 83Zm-15 29q28-54 75-28-25 31-75 28Zm-11 0q-48-34-16-81 23 11 16 81Z" />
    <g transform="rotate(-8 124 170)">
      <path fill={green} d="M54 87h134v151c0 27-134 27-134 0Z" />
      <path fill="#397158" d="M64 107h20v144l-20-5Z" />
      <path fill={paper} d="M54 130q67 23 134 0v77q-66 25-134 0Z" />
      <circle cx="121" cy="173" r="30" fill={red} />
      <path d="M122 187q-2-31 20-31-1 24-20 31Zm0 0q-23-1-22-21 14 1 22 21Z" fill={paper} />
      <path d="M51 80h140v25c0 22-140 22-140 0Z" fill="#a87b3c" />
      <ellipse cx="121" cy="80" rx="70" ry="16" fill="#e1bf83" />
      <ellipse cx="121" cy="80" rx="55" ry="10" fill="none" stroke="#9c733a" />
    </g>
    <g transform="rotate(19 244 187)">
      <path d="M233 73h22l-2 72 21 63h-60l21-63Z" fill="#d4a458" />
      <path d="M234 138h20m-20 6h20" stroke="#875435" strokeWidth="3" />
      {[...Array(8)].map((_,i)=><path key={i} d={`M${235+i*2.5} 149l${(i-3.5)*5.6} 59`} stroke="#a06938" />)}
    </g>
    <path fill={navy} d="M156 195h163q-3 62-58 72v11h-48v-11q-52-11-57-72Z" />
    <ellipse cx="237" cy="196" rx="82" ry="23" fill={paper} />
    <ellipse cx="237" cy="200" rx="71" ry="14" fill="#809c4a" />
    <path d="M188 200q32-13 64-6t25 2m-59 9q23-5 38 1M179 227q57 23 118 0m-105 16q42 16 90 1" stroke={paper} fill="none" strokeLinecap="round" strokeWidth="2.5" />
    <Blossom x={65} y={266} size={1.2}/><Blossom x={99} y={282} size={.6}/>
    <g transform="rotate(-17 211 80)">
      <path d="M246 109l33 55" stroke={navy} strokeWidth="15" strokeLinecap="round"/>
      <circle cx="220" cy="82" r="48" stroke={navy} strokeWidth="8" fill={paper} fillOpacity=".73"/>
      <path d="M191 81q4-26 27-28" fill="none" stroke="white" strokeWidth="6" strokeLinecap="round"/>
      <path d="M203 84l13 11 23-27" stroke={red} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="7"/>
    </g>
  </svg>;
}
