import { useEffect, useRef, useState } from "react";

type Point = readonly [number, number];
type Pose = readonly [Point, Point, Point, Point, Point, Point, Point];
type Segment = readonly [Point, Point];
type Movement = {
  start: Pose;
  end: Pose;
  supports: Segment[];
  equipment?: "bar" | "cable" | "dumbbell";
};

const floor: Segment = [
  [28, 139],
  [258, 139],
];
const wall: Segment = [
  [226, 30],
  [226, 139],
];
const platform: Segment = [
  [185, 96],
  [235, 96],
];

function pushUp(variant: "floor" | "knees" | "incline" | "wall", closeGrip = false): Movement {
  const hand: Record<typeof variant, Point> = {
    floor: [194, 135],
    knees: [194, 135],
    incline: [198, 94],
    wall: [222, 75],
  };
  const poses: Record<typeof variant, [Pose, Pose]> = {
    floor: [
      [[212, 73], [188, 83], [194, 110], hand.floor, [123, 100], [91, 114], [60, 135]],
      [[214, 104], [185, 114], [159, 117], hand.floor, [123, 124], [91, 129], [60, 135]],
    ],
    knees: [
      [[210, 75], [187, 83], [193, 110], hand.knees, [139, 105], [102, 135], [65, 111]],
      [[211, 103], [185, 113], [160, 118], hand.knees, [140, 124], [102, 135], [65, 111]],
    ],
    incline: [
      [[194, 42], [168, 53], [183, 73], hand.incline, [124, 83], [94, 105], [65, 135]],
      [[216, 63], [188, 70], [161, 84], hand.incline, [134, 95], [100, 111], [65, 135]],
    ],
    wall: [
      [[170, 50], [168, 74], [194, 75], hand.wall, [143, 99], [126, 117], [112, 135]],
      [[207, 52], [198, 74], [190, 102], hand.wall, [163, 99], [138, 117], [112, 135]],
    ],
  };
  const [start, lowered] = poses[variant];
  const end: Pose =
    closeGrip && variant !== "wall"
      ? [
          lowered[0],
          lowered[1],
          [lowered[2][0] - 7, lowered[2][1] - 2],
          lowered[3],
          lowered[4],
          lowered[5],
          lowered[6],
        ]
      : lowered;
  return {
    start,
    end,
    supports:
      variant === "wall" ? [floor, wall] : variant === "incline" ? [floor, platform] : [floor],
  };
}

function press(incline: boolean): Movement {
  const head: Point = incline ? [113, 47] : [75, 82];
  const shoulder: Point = incline ? [127, 66] : [101, 88];
  const hip: Point = [162, 104];
  const knee: Point = [203, 106];
  const foot: Point = [206, 135];
  return {
    start: [
      head,
      shoulder,
      [shoulder[0] + 10, shoulder[1] + 22],
      [shoulder[0] + 21, shoulder[1] - 7],
      hip,
      knee,
      foot,
    ],
    end: [
      head,
      shoulder,
      [shoulder[0] + 8, shoulder[1] - 29],
      [shoulder[0] + 17, shoulder[1] - 58],
      hip,
      knee,
      foot,
    ],
    supports: [
      floor,
      incline
        ? [
            [108, 59],
            [162, 112],
          ]
        : [
            [60, 102],
            [164, 111],
          ],
      [
        [162, 112],
        [211, 112],
      ],
    ],
    equipment: "bar",
  };
}

function pushDown(rope: boolean): Movement {
  return {
    start: [
      [125, 48],
      [129, 70],
      [142, 95],
      [172, 86],
      [120, 101],
      [126, 119],
      [121, 135],
    ],
    end: [
      [125, 48],
      [129, 70],
      [142, 95],
      [147, 125],
      [120, 101],
      [126, 119],
      [121, 135],
    ],
    supports: [
      floor,
      [
        [210, 18],
        [210, 139],
      ],
      [
        [160, 18],
        [210, 18],
      ],
    ],
    equipment: rope ? "cable" : "bar",
  };
}

const overhead: Movement = {
  start: [
    [147, 60],
    [137, 80],
    [130, 49],
    [105, 66],
    [132, 105],
    [132, 120],
    [131, 135],
  ],
  end: [
    [147, 60],
    [137, 80],
    [130, 49],
    [130, 19],
    [132, 105],
    [132, 120],
    [131, 135],
  ],
  supports: [floor],
  equipment: "dumbbell",
};

const movements: Record<string, Movement> = {
  "supino-reto": press(false),
  "supino-inclinado": press(true),
  "crucifixo-maquina": {
    start: [
      [140, 55],
      [140, 76],
      [182, 81],
      [190, 57],
      [140, 110],
      [154, 119],
      [158, 136],
    ],
    end: [
      [140, 55],
      [140, 76],
      [153, 93],
      [155, 71],
      [140, 110],
      [154, 119],
      [158, 136],
    ],
    supports: [
      floor,
      [
        [112, 74],
        [112, 115],
      ],
      [
        [112, 115],
        [161, 115],
      ],
    ],
  },
  "flexao-peito": pushUp("floor"),
  "flexao-parede": pushUp("wall"),
  "flexao-inclinada": pushUp("incline"),
  "flexao-joelhos": pushUp("knees"),
  "triceps-parede": pushUp("wall", true),
  "triceps-inclinada": pushUp("incline", true),
  "triceps-joelhos": pushUp("knees", true),
  "triceps-pulley": pushDown(false),
  "triceps-corda": pushDown(true),
  "triceps-frances": overhead,
  "triceps-testa": {
    start: [
      [87, 85],
      [108, 91],
      [113, 59],
      [87, 69],
      [160, 95],
      [198, 105],
      [202, 135],
    ],
    end: [
      [87, 85],
      [108, 91],
      [113, 59],
      [118, 29],
      [160, 95],
      [198, 105],
      [202, 135],
    ],
    supports: [
      floor,
      [
        [70, 103],
        [197, 111],
      ],
    ],
    equipment: "dumbbell",
  },
  "triceps-extensao-manual": {
    start: [
      [140, 54],
      [136, 75],
      [144, 102],
      [173, 91],
      [129, 106],
      [135, 121],
      [134, 135],
    ],
    end: [
      [140, 54],
      [136, 75],
      [144, 102],
      [153, 130],
      [129, 106],
      [135, 121],
      [134, 135],
    ],
    supports: [floor],
  },
};

function draw(ctx: CanvasRenderingContext2D, movement: Movement, progress: number, id: string) {
  const point = (index: number): Point => {
    const [fromX, fromY] = movement.start[index];
    const [toX, toY] = movement.end[index];
    return [fromX + (toX - fromX) * progress, fromY + (toY - fromY) * progress];
  };
  const [head, shoulder, elbow, hand, hip, knee, foot] = Array.from({ length: 7 }, (_, i) =>
    point(i),
  );
  const line = (points: Point[], color: string, width: number) => {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    points.slice(1).forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  };

  ctx.clearRect(0, 0, 280, 154);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  movement.supports.forEach(([a, b]) => line([a, b], "#789278", 3));
  if (id === "triceps-corda" || id === "triceps-pulley") {
    line([[160, 18], hand], "#9eb09d", 2);
  }
  if (id === "triceps-extensao-manual") {
    line([[shoulder[0] - 5, shoulder[1] + 4], [114, 98], hand], "#9eb09d", 4);
  }
  if (id === "crucifixo-maquina") {
    const mirror = ([x, y]: Point): Point => [280 - x, y];
    line([shoulder, mirror(elbow), mirror(hand)], "#afd95e", 5);
  }
  line([head, shoulder, hip, knee, foot, [foot[0] + 9, foot[1]]], "#e3eadf", 6);
  line([shoulder, elbow, hand], "#b8f23d", 5);
  ctx.beginPath();
  ctx.arc(...head, 9, 0, 2 * Math.PI);
  ctx.fillStyle = "#e3eadf";
  ctx.fill();
  if (movement.equipment === "bar" || movement.equipment === "dumbbell") {
    const [x, y] = hand;
    line(
      [
        [x - 12, y],
        [x + 12, y],
      ],
      "#e3eadf",
      3,
    );
    line(
      [
        [x - 10, y - 6],
        [x - 10, y + 6],
      ],
      "#e3eadf",
      4,
    );
    line(
      [
        [x + 10, y - 6],
        [x + 10, y + 6],
      ],
      "#e3eadf",
      4,
    );
  }
}

export default function ExerciseDemonstration({
  exerciseId,
  name,
}: {
  exerciseId: string;
  name: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [playing, setPlaying] = useState(false);
  const [finalPose, setFinalPose] = useState(false);
  const movement = movements[exerciseId];

  useEffect(() => {
    const context = canvas.current?.getContext("2d");
    if (!movement || !context) return;
    context.setTransform(2, 0, 0, 2, 0, 0);
    draw(context, movement, Number(finalPose), exerciseId);
    if (!playing) return;

    let frame: number;
    const start = performance.now();
    const animate = (now: number) => {
      const cycle = ((now - start) % 3200) / 3200;
      draw(context, movement, (1 - Math.cos(cycle * 2 * Math.PI)) / 2, exerciseId);
      frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [exerciseId, finalPose, movement, playing]);

  if (!movement) return <p>Veja as instruções de execução abaixo.</p>;

  return (
    <figure className="ev-exercise-demo">
      <canvas
        width={560}
        height={308}
        ref={canvas}
        role="img"
        aria-label={`Ilustração de ${name}`}
      />
      <figcaption>
        <button type="button" className="ev-text-button" onClick={() => setPlaying(!playing)}>
          {playing ? "Pausar demonstração" : "Reproduzir demonstração"}
        </button>
        <button
          type="button"
          className="ev-text-button"
          disabled={playing}
          onClick={() => setFinalPose(!finalPose)}
        >
          {finalPose ? "Ver posição inicial" : "Ver posição final"}
        </button>
      </figcaption>
    </figure>
  );
}
