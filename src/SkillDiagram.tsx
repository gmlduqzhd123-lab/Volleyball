import { useId, type ReactNode } from "react";

const ink = "#1b4138";
const skin = "#f3bd92";
const farSkin = "#d99e76";
const jersey = "#4b8b71";

function BallAt({ x, y }: { x: number; y: number }) {
  return <g transform={`translate(${x} ${y})`}>
    <circle r="10" fill="#f7c74c" stroke={ink} strokeWidth="2" />
    <path d="M-9 -3Q-2 -5 1 1Q3 6 8 6 M1 1Q4 -5 3 -9 M-8 5Q-5 1 -3 -3"
      fill="none" stroke={ink} strokeWidth="1.25" />
  </g>;
}

function Head({ x, y, front = false }: { x: number; y: number; front?: boolean }) {
  return <g transform={`translate(${x} ${y})`}>
    <path d="M-3 7v8h7V6" fill={skin} stroke={ink} strokeWidth="1.8" />
    <ellipse rx="8.8" ry="10.8" fill={skin} stroke={ink} strokeWidth="2" />
    <path d={front ? "M-8 0Q-12 -11 -2 -12Q9 -14 9 -2L4 -7Q1 -3 -4 -6Z" :
      "M-8 3Q-13 -7 -6 -11Q4 -17 10 -7Q6 -5 2 -7L-3 -3L-4 3Z"} fill={ink} />
    {front ? <path d="M-4 1h.7M3 1h.7" stroke={ink} strokeWidth="1.8" /> :
      <circle cx="5.3" cy="0.6" r="1" fill={ink} />}
  </g>;
}

function Limb({ path, far = false }: { path: string; far?: boolean }) {
  return <g fill="none" strokeLinejoin="round" strokeLinecap="round">
    <path d={path} stroke={far ? "#416352" : ink} strokeWidth="9" />
    <path d={path} stroke={far ? farSkin : skin} strokeWidth="5.5" />
  </g>;
}

function Leg({ path, shorts, shoe, far = false }: { path: string; shorts: string; shoe: string; far?: boolean }) {
  return <g>
    <Limb path={path} far={far} />
    <path d={shorts} fill="none" stroke={far ? "#456659" : ink} strokeWidth="12" />
    <path d={shoe} fill="none" stroke={ink} strokeWidth="6" strokeLinecap="round" />
  </g>;
}

function Shirt({ path, seam }: { path: string; seam: string }) {
  return <g strokeLinejoin="round">
    <path d={path} fill={jersey} stroke={ink} strokeWidth="2.5" />
    <path d={seam} fill="none" stroke="#d7eaca" strokeWidth="2.2" strokeLinecap="round" />
  </g>;
}

function Hand({ path }: { path: string }) {
  return <path d={path} fill={skin} stroke={ink} strokeWidth="1.7" strokeLinejoin="round" />;
}

function OpenHand({ x, y, angle }: { x: number; y: number; angle: number }) {
  return <g transform={`translate(${x} ${y}) rotate(${angle})`}>
    <Hand path="M-3 2L-5 -1L-8 -5Q-8.5 -7 -6.5 -6L-3.7 -3.8L-5 -10Q-5.4 -12 -3.6 -11.2L-1.7 -6L-2 -12Q-1.7 -14 0 -12.5L1 -6L2 -11.5Q2.8 -13 3.6 -11.2L3.6 -5.5L5 -9Q6.3 -10.5 6.6 -8.4L5 -1L3 2Z" />
  </g>;
}

function Net({ x, y, width }: { x: number; y: number; width: number }) {
  return <g transform={`translate(${x} ${y})`} fill="none">
    <rect x="0" y="0" width={width} height="24" fill="#e2e9d9" opacity=".7" />
    <g stroke="#a3b4a1" strokeWidth="1">
      <path d={`M0 8h${width}M0 16h${width}M0 24h${width}`} />
      {Array.from({ length: Math.floor(width / 10) }, (_, i) =>
        <path key={i} d={`M${(i + 1) * 10} 0v24`} />)}
    </g>
    <path d={`M0 0h${width}`} stroke="#647f6f" strokeWidth="3" />
  </g>;
}

type MotionScene = (arrowId: string) => ReactNode;

function Flight({ path, arrowId }: { path: string; arrowId: string }) {
  return <path d={path} fill="none" stroke="#47705d" strokeWidth="2.4"
    strokeDasharray="4 5" strokeLinecap="round" markerEnd={`url(#${arrowId})`} />;
}

const underhand: MotionScene = arrowId => <>
  <Leg far path="M89 99L75 112L56 136" shorts="M90 98L82 108" shoe="M56 136l11 1" />
  <Leg path="M93 100L116 111L106 136" shorts="M92 99l14 7" shoe="M106 136l12 1" />
  <Limb far path="M104 68L130 77L156 79" />
  <Head x={110} y={53} />
  <Shirt path="M101 63Q108 61 113 71L107 87L97 103L80 96L91 74Z" seam="M85 92l10 5" />
  <Limb path="M106 75L132 83L157 83" />
  <Hand path="M155 80q5 -4 10 -2l3 3q1 3 -3 4l-8 1Z" />
  <BallAt x={143} y={71} />
  <Flight path="M156 63Q177 44 202 34" arrowId={arrowId} />
</>;

const overhand: MotionScene = arrowId => <>
  <Leg far path="M116 98L103 115L106 136" shorts="M116 98l-7 11" shoe="M106 136l-9 1" />
  <Leg path="M123 99L136 116L133 136" shorts="M123 99l7 11" shoe="M133 136l10 1" />
  <Head x={119} y={55} front />
  <Shirt path="M109 68Q119 63 129 68L133 78L128 101Q119 105 109 101L105 79Z" seam="M110 96q8 3 17 0" />
  <Limb far path="M108 73L94 58L104 39" />
  <Limb path="M130 73L145 58L135 39" />
  <OpenHand x={104} y={38} angle={34} />
  <OpenHand x={135} y={38} angle={-34} />
  <BallAt x={120} y={25} />
  <Flight path="M134 21Q150 12 172 10" arrowId={arrowId} />
</>;

const serve: MotionScene = arrowId => <>
  <path d="M156 142l13 -8" fill="none" stroke="#6b8970" strokeWidth="3" />
  <Leg far path="M91 98L76 114L61 135" shorts="M91 98l-9 12" shoe="M61 135l12 2" />
  <Leg path="M99 98L111 112L116 136" shorts="M99 98l9 11" shoe="M116 136l12 1" />
  <Limb far path="M103 64L124 62L137 56" />
  <Hand path="M135 54l4 -3l6 -2q3 0 2 2l-5 3l5 -1q2 1 0 3l-9 3Z" />
  <Head x={100} y={48} />
  <Shirt path="M92 60Q102 57 108 66L106 82L103 101L86 101L86 77Z" seam="M88 94h13" />
  <Limb path="M98 68L114 83L133 88" />
  <Hand path="M131 85l4 -3l6 -2q3 0 2 3l-5 7l-5 1Z" />
  <BallAt x={146} y={78} />
  <Flight path="M158 72Q182 54 209 50" arrowId={arrowId} />
  <path d="M67 75q9 20 35 21" fill="none" stroke="#849c85" strokeDasharray="2 4" strokeWidth="1.8" />
</>;

const spike: MotionScene = arrowId => <>
  <Net x={174} y={62} width={48} />
  <path d="M219 63v74" stroke="#8ea68f" strokeWidth="3" />
  <Leg far path="M100 89L83 103L62 95" shorts="M100 89l-12 11" shoe="M62 95l-6 5" />
  <Leg path="M101 91L108 105L97 121" shorts="M101 91l5 12" shoe="M97 121l9 4" />
  <Limb far path="M107 57L124 71L140 63" />
  <Head x={110} y={42} />
  <Shirt path="M100 54Q108 50 116 57L115 72L104 93L87 87L95 70Z" seam="M91 83l12 5" />
  <Limb path="M111 59L123 39L132 25" />
  <OpenHand x={132} y={25} angle={55} />
  <BallAt x={149} y={19} />
  <Flight path="M161 23Q184 34 209 54" arrowId={arrowId} />
</>;

const blocking: MotionScene = arrowId => <>
  <Net x={22} y={48} width={196} />
  <Leg far path="M111 88L103 103L105 122" shorts="M111 88l-6 10" shoe="M105 122l-7 3" />
  <Leg path="M124 88L131 103L130 122" shorts="M124 88l5 10" shoe="M130 122l9 3" />
  <Head x={118} y={46} front />
  <Shirt path="M106 59Q119 53 129 59L133 69L129 90Q116 94 105 90L102 68Z" seam="M107 84q10 3 20 0" />
  <Limb far path="M105 63L99 46L97 28" />
  <Limb path="M130 63L135 45L138 27" />
  <OpenHand x={97} y={27} angle={-8} />
  <OpenHand x={138} y={26} angle={12} />
  <BallAt x={151} y={18} />
  <Flight path="M206 8Q185 7 166 15" arrowId={arrowId} />
</>;

const dig: MotionScene = arrowId => <>
  <Leg far path="M82 102L66 119L42 134" shorts="M83 101l-9 11" shoe="M42 134l7 4" />
  <Leg path="M88 104L115 105L125 135" shorts="M87 104l17 1" shoe="M125 135l13 2" />
  <Limb far path="M108 84L129 99L151 106" />
  <Head x={117} y={71} />
  <Shirt path="M105 80Q113 78 118 87L103 101L92 110L75 102L92 87Z" seam="M81 100l10 6" />
  <Limb path="M108 90L129 103L152 110" />
  <Hand path="M151 106q5 -2 10 1l4 3q1 3 -3 3l-10 -1Z" />
  <BallAt x={147} y={96} />
  <Flight path="M207 32L159 82" arrowId={arrowId} />
  <path d="M202 28l-13 12m19 -7l-10 10" stroke="#94a992" strokeWidth="1.6" strokeLinecap="round" />
</>;

const diagrams: Record<string, { name: string; cue: string; description: string; scene: MotionScene }> = {
  "underhand-pass": {
    name: "언더핸드 패스", cue: "두 팔을 나란히 펴서 손목 위의 평평한 면으로 받아요.",
    description: "무릎을 굽힌 선수가 몸 앞에서 두 손을 모읍니다. 공이 아래팔에 닿고 점선 화살표가 앞쪽 위로 이어집니다.", scene: underhand,
  },
  "overhand-pass": {
    name: "오버핸드 패스", cue: "이마 위에서 손가락을 벌려 공을 올려요.",
    description: "선수가 공 아래에 서서 양 팔꿈치를 굽히고 이마 위에 두 손을 펼칩니다. 손끝에서 출발한 공이 위로 향합니다.", scene: overhand,
  },
  serve: {
    name: "서브", cue: "언더핸드 서브는 공을 놓은 뒤 한 손으로 공의 아래 뒤쪽을 쳐요.",
    description: "앞뒤로 발을 벌린 선수가 공을 놓은 손을 치우고 반대 팔을 아래에서 앞으로 휘두릅니다. 화살표가 공을 보낼 방향을 가리킵니다.", scene: serve,
  },
  spike: {
    name: "스파이크", cue: "점프해 몸 앞 높은 곳에서 손바닥으로 공을 쳐요.",
    description: "두 발이 바닥에서 떨어진 선수가 한 손을 머리 위로 뻗습니다. 높은 타점의 공에서 네트 너머 아래쪽으로 화살표가 이어집니다.", scene: spike,
  },
  blocking: {
    name: "블로킹", cue: "네트 앞에서 점프해 두 손을 벌려 위로 뻗어요.",
    description: "네트를 바라본 선수가 두 발로 뛰어 손바닥을 나란히 높이 펼칩니다. 상대편에서 날아온 공이 펼친 손 가까이 다가옵니다.", scene: blocking,
  },
  dig: {
    name: "디그", cue: "무릎과 몸을 낮춰 강하게 내려오는 공을 아래팔로 받아내요.",
    description: "두 발을 넓게 디딘 선수가 무릎을 깊이 굽혀 몸을 낮춥니다. 대각선으로 빠르게 내려온 공이 무릎 높이의 아래팔에 닿습니다.", scene: dig,
  },
};

export function SkillDiagram({ skillId, withCaption = false }: { skillId: string; withCaption?: boolean }) {
  const id = useId();
  if (!Object.hasOwn(diagrams, skillId)) return null;
  const diagram = diagrams[skillId];
  const arrowId = `${id}-flight`;
  const illustration = <svg viewBox="0 0 240 152" data-skill={skillId} role="img"
    aria-label={`${diagram.name}. ${diagram.cue}`} aria-describedby={`${id}-desc`}>
    <desc id={`${id}-desc`}>{diagram.description}</desc>
    <defs>
      <marker id={arrowId} viewBox="0 0 8 8" refX="6.5" refY="4" markerWidth="5.5" markerHeight="5.5" orient="auto">
        <path d="M1 1.2L6.5 4L1 6.8" fill="none" stroke="#47705d" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </marker>
    </defs>
    <ellipse cx="109" cy="138" rx="47" ry="3.1" fill="#849d7f" opacity=".26" />
    <path d="M23 138h193" fill="none" stroke="#9aa990" strokeWidth="1.4" />
    {diagram.scene(arrowId)}
  </svg>;
  return withCaption
    ? <figure className="skill-motion">{illustration}<figcaption>{diagram.cue}</figcaption></figure>
    : illustration;
}
