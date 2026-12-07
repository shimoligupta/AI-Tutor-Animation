import React from "react";
import {
  AbsoluteFill,
  Composition,
  useCurrentFrame,
  interpolate,
} from "remotion";

type AnimationLayer = {
  id?: string;
  name?: string;
  label?: string;
  shape?: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  color?: string;
  stroke?: string;
  fill?: string;
  icon?: string;
  value?: string | number | null;
  d?: string;
  path?: string;
};

type AnimationStep = {
  title?: string;
  explanation?: string;
  action?: string;
  target?: string;
  from?: string;
  to?: string | { x?: number; y?: number };
  value?: string | number | null;
};

type AnimationPlan = {
  visual_scene?: {
    description?: string;
    sprite_target?: string | null;
    elements?: AnimationLayer[];
    layers?: AnimationLayer[];
  };
  steps?: AnimationStep[];
};

type Props = {
  title?: string;
  animationPlan?: AnimationPlan;
  animationSprite?: string | null;
};

const layerPalette = [
  "#7dd3fc",
  "#fda4af",
  "#fde68a",
  "#a7f3d0",
  "#c4b5fd",
  "#fdba74",
];

export function getStepFrameDurations(steps: AnimationStep[]) {
  return steps.map((step) => {
    const wordCount = String(step?.explanation || "")
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .length;
    const seconds = Math.max(2.5, wordCount / 2.5 + 0.6);
    return Math.min(180, Math.ceil(seconds * 30));
  });
}

export const AnimatedScene: React.FC<Props> = ({
  title = "AI Tutor",
  animationPlan,
  animationSprite,
}) => {
  const frame = useCurrentFrame();

  const sceneElements = animationPlan?.visual_scene?.elements;
  const elements =
    sceneElements?.length
      ? sceneElements
      : animationPlan?.visual_scene?.layers || [];

  const steps =
    animationPlan?.steps || [];
  const stepDurations =
    getStepFrameDurations(steps);
console.log("RENDERING TITLE:", title);
console.log(
  "RENDERING SCENE:",
  animationPlan?.visual_scene?.description
);

console.log(
  "RENDERING ELEMENTS:",
  elements.map((element) => element.name)
);
console.log(
  "FULL VISUAL LAYERS:",
  elements
);
  let safeStep = 0;
  let stepStartFrame = 0;

  while (
    safeStep < steps.length - 1 &&
    frame >= stepStartFrame + stepDurations[safeStep]
  ) {
    stepStartFrame += stepDurations[safeStep];
    safeStep++;
  }

  const localFrame = frame - stepStartFrame;

  function matchName(
    elementName: string | undefined,
    targetName: string | undefined
  ) {
    const a =
      String(elementName || "")
        .toLowerCase()
        .trim();

    const b =
      String(targetName || "")
        .toLowerCase()
        .trim();

    if (!a || !b) {
      return false;
    }

    return (
      a === b ||
      a.includes(b) ||
      b.includes(a)
    );
  }

  function findElement(name: string): AnimationLayer | undefined {
    return elements.find((element) =>
      matchName(element.id, name) ||
      matchName(element.name, name) ||
      matchName(element.label, name)
    );
  }

  const spriteTarget =
    (animationPlan?.visual_scene?.sprite_target
      ? findElement(animationPlan.visual_scene.sprite_target)
      : undefined) ||
    elements.find((element) => {
      const description =
        `${element.id || ""} ${element.name || ""} ${element.label || ""}`
          .toLowerCase();
      const shape = String(element.shape || "").toLowerCase();

      return (
        !/background|arrow|particle|label/.test(description) &&
        !["line", "arrow", "wire"].includes(shape)
      );
    });

  function targetsElement(
    step: AnimationStep | undefined,
    element: AnimationLayer
  ) {
    return (
      matchName(step?.target, element.id) ||
      matchName(step?.target, element.name) ||
      matchName(step?.target, element.label)
    );
  }

  function getStartPosition(element: AnimationLayer) {
    return {
      x: Number(element.x ?? 0),
      y: Number(element.y ?? 0),
    };
  }

  function getMoveDestination(
    element: AnimationLayer,
    step: AnimationStep
  ) {
    if (
      step &&
      typeof step.to === "object" &&
      step.to !== null
    ) {
      return {
        x: Number(step.to.x ?? element.x ?? 0),
        y: Number(step.to.y ?? element.y ?? 0),
      };
    }

    if (typeof step?.to === "string") {
      const destination =
        findElement(step.to);

      if (destination) {
        return {
          x:
            Number(destination.x ?? 0) +
            (
              Number(destination.width ?? 100) -
              Number(element.width ?? 100)
            ) / 2,

          y:
            Number(destination.y ?? 0) +
            (
              Number(destination.height ?? 60) -
              Number(element.height ?? 60)
            ) / 2,
        };
      }
    }

    return getStartPosition(element);
  }

  function getPosition(
    element: AnimationLayer,
    upToStep: number
  ) {
    let position =
      getStartPosition(element);

    for (
      let i = 0;
      i < upToStep;
      i++
    ) {
      const step = steps[i];

      if (
        step?.action === "move" &&
        targetsElement(step, element)
      ) {
        position =
          getMoveDestination(
            element,
            step
          );
      }
    }

    return position;
  }

  function getFirstStep(
    element: AnimationLayer
  ) {
    const index =
      steps.findIndex((step) => {
        return (
          targetsElement(step, element) ||
          matchName(step.from, element.id) ||
          matchName(step.from, element.name) ||
          matchName(
            typeof step.to === "string" ? step.to : undefined,
            element.id
          ) ||
          matchName(
            typeof step.to === "string" ? step.to : undefined,
            element.name
          )
        );
      });

    return index === -1 ? 0 : index;
  }

  function getElementOpacity(element: AnimationLayer) {
    const currentStep = steps[safeStep];
    const firstStep = getFirstStep(element);
    const firstAction = steps[firstStep]?.action;
    let opacity =
      firstStep < safeStep ||
      (firstStep === safeStep &&
        firstAction !== "show" &&
        firstAction !== "create" &&
        firstAction !== "insert" &&
        firstAction !== "fade")
        ? 1
        : 0;

    for (let i = 0; i < safeStep; i++) {
      const step = steps[i];
      if (!targetsElement(step, element)) continue;

      if (
        step.action === "show" ||
        step.action === "create" ||
        step.action === "insert"
      ) {
        opacity = 1;
      }
      if (step.action === "hide" || step.action === "remove") {
        opacity = 0;
      }
      if (step.action === "fade") {
        opacity = Math.max(0, Math.min(1, Number(step.value ?? 1)));
      }
    }

    if (targetsElement(currentStep, element)) {
      if (
        currentStep.action === "show" ||
        currentStep.action === "create" ||
        currentStep.action === "insert"
      ) {
        return interpolate(localFrame, [0, 12], [opacity, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
      }

      if (
        currentStep.action === "hide" ||
        currentStep.action === "remove"
      ) {
        return interpolate(localFrame, [0, 35], [opacity, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
      }

      if (currentStep.action === "fade") {
        const requestedOpacity = Number(currentStep.value ?? 1);
        const targetOpacity = Number.isFinite(requestedOpacity)
          ? Math.max(0, Math.min(1, requestedOpacity))
          : 1;
        const duration = targetOpacity > opacity ? 12 : 35;
        return interpolate(
          localFrame,
          [0, duration],
          [opacity, targetOpacity],
          {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }
        );
      }
    }

    return opacity;
  }

  function getElementValue(element: AnimationLayer) {
    let value = element.value;

    for (let i = 0; i <= safeStep; i++) {
      const step = steps[i];
      if (
        step.action === "change_value" &&
        targetsElement(step, element)
      ) {
        value = step.value;
      }
    }

    return value;
  }

  function getElementTransform(element: AnimationLayer) {
    let scale = 1;
    let rotation = 0;

    for (let i = 0; i < safeStep; i++) {
      const step = steps[i];
      if (!targetsElement(step, element)) continue;

      if (step.action === "scale") {
        scale = Number(step.value ?? 1);
      }
      if (step.action === "rotate") {
        rotation = Number(step.value ?? 0);
      }
    }

    const currentStep = steps[safeStep];
    if (!targetsElement(currentStep, element)) {
      return { scale, rotation };
    }

    const progress = interpolate(localFrame, [0, 35], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });

    if (currentStep.action === "scale") {
      scale += (Number(currentStep.value ?? 1) - scale) * progress;
    }
    if (currentStep.action === "rotate") {
      rotation += (Number(currentStep.value ?? 0) - rotation) * progress;
    }

    return { scale, rotation };
  }

  function isHighlighted(element: AnimationLayer) {
    let highlighted = false;

    for (let i = 0; i <= safeStep; i++) {
      const step = steps[i];
      if (!targetsElement(step, element)) continue;

      if (step.action === "highlight" || step.action === "compare") {
        highlighted = true;
      }
      if (step.action === "unhighlight") {
        highlighted = false;
      }
    }

    return highlighted;
  }

  const connectionLines =
    steps.map(
      (step, index) => {
        if (
          step.action !== "connect"
        ) {
          return null;
        }

        if (
          index > safeStep
        ) {
          return null;
        }

        const from =
          typeof step.from === "string"
            ? findElement(step.from)
            : undefined;

        const to =
          typeof step.to === "string"
            ? findElement(step.to)
            : undefined;

        if (!from || !to) {
          return null;
        }

        const fromPos =
          getPosition(
            from,
            index
          );

        const toPos =
          getPosition(
            to,
            index
          );

        const startX =
          fromPos.x +
          Number(from.width ?? 100) / 2;

        const startY =
          fromPos.y +
          Number(from.height ?? 60) / 2;

        const endX =
          toPos.x +
          Number(to.width ?? 100) / 2;

        const endY =
          toPos.y +
          Number(to.height ?? 60) / 2;

        const progress =
          index === safeStep
            ? interpolate(
                localFrame,
                [0, 25],
                [0, 1],
                {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                }
              )
            : 1;

        const currentX =
          startX +
          (endX - startX) *
            progress;

        const currentY =
          startY +
          (endY - startY) *
            progress;

        return (
          <line
            key={`connection-${index}`}
            x1={startX}
            y1={startY}
            x2={currentX}
            y2={currentY}
            stroke="#555"
            strokeWidth={4}
            markerEnd="url(#arrow)"
          />
        );
      }
    );

  const currentStep = steps[safeStep];
  const movingElement =
    currentStep?.action === "move"
      ? elements.find((element) =>
          targetsElement(currentStep, element)
        )
      : undefined;
  let moveDirectionArrow: React.ReactNode = null;
  if (movingElement && currentStep) {
    const start =
      getPosition(movingElement, safeStep);
    const end =
      getMoveDestination(movingElement, currentStep);
    const width =
      Number(movingElement.width ?? 100);
    const height =
      Number(movingElement.height ?? 60);
    const progress =
      interpolate(localFrame, [0, 35], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });

    moveDirectionArrow = (
      <line
        x1={start.x + width / 2}
        y1={start.y + height / 2}
        x2={start.x + width / 2 + (end.x - start.x) * progress}
        y2={start.y + height / 2 + (end.y - start.y) * progress}
        stroke={movingElement.stroke || "#dc2626"}
        strokeWidth={5}
        strokeDasharray="10 7"
        markerEnd="url(#flow-arrow)"
      />
    );
  }

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#eef3f8",
        fontFamily: "Arial",
      }}
    >
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 1280 720"
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          zIndex: 2,
        }}
      >
        <defs>
          <marker
            id="arrow"
            markerWidth="10"
            markerHeight="10"
            refX="9"
            refY="5"
            orient="auto"
          >
            <path
              d="M 0 0 L 10 5 L 0 10 Z"
              fill="#555"
            />
          </marker>
          <marker
            id="flow-arrow"
            markerWidth="10"
            markerHeight="10"
            refX="9"
            refY="5"
            orient="auto"
          >
            <path
              d="M 0 0 L 10 5 L 0 10 Z"
              fill={movingElement?.stroke || "#dc2626"}
            />
          </marker>
        </defs>

        {connectionLines}
        {moveDirectionArrow}

        {elements.map(
          (
            element,
            index: number
          ) => {
            const position =
              getPosition(
                element,
                safeStep
              );

            let x = position.x;
            let y = position.y;

            const width =
              Number(
                element.width ?? 100
              );

            const height =
              Number(
                element.height ?? 60
              );

            const shape =
              String(
                element.shape ||
                  "rectangle"
              ).toLowerCase();

            const opacity =
              getElementOpacity(element);

            const isCurrentMove =
              steps[safeStep]?.action === "move" &&
              targetsElement(steps[safeStep], element);

            if (isCurrentMove) {
              const start =
                getPosition(
                  element,
                  safeStep
                );

              const end =
                getMoveDestination(
                  element,
                  steps[safeStep]
                );

              const moveProgress =
                interpolate(
                  localFrame,
                  [0, 35],
                  [0, 1],
                  {
                    extrapolateLeft:
                      "clamp",
                    extrapolateRight:
                      "clamp",
                  }
                );

              x =
                start.x +
                (end.x - start.x) *
                  moveProgress;

              y =
                start.y +
                (end.y - start.y) *
                  moveProgress;
            }

            const highlighted =
              isHighlighted(
                element
              );

            const strokeWidth =
              highlighted ? 6 : 3;

            const fill =
              element.color ||
              layerPalette[index % layerPalette.length];

            const stroke =
              highlighted
                ? "#ff9800"
                : element.stroke || "#334155";

            const transform =
              getElementTransform(element);

            const value =
              getElementValue(element);

            const centerX = x + width / 2;
            const centerY = y + height / 2;
            const spriteX =
              shape === "path"
                ? Number(element.x ?? 0)
                : x;
            const spriteY =
              shape === "path"
                ? Number(element.y ?? 0)
                : y;
            const elementTransform =
              shape === "path"
                ? `translate(${x - Number(element.x ?? 0)} ${y - Number(element.y ?? 0)}) translate(${centerX} ${centerY}) rotate(${transform.rotation}) scale(${transform.scale}) translate(${-centerX} ${-centerY})`
                : `translate(${centerX} ${centerY}) rotate(${transform.rotation}) scale(${transform.scale}) translate(${-centerX} ${-centerY})`;

            return (
              <g
                key={index}
                opacity={opacity}
                transform={elementTransform}
              >
                {animationSprite && element === spriteTarget ? (
                  <image
                    href={animationSprite}
                    x={spriteX}
                    y={spriteY}
                    width={width}
                    height={height}
                    preserveAspectRatio="xMidYMid meet"
                    style={{ mixBlendMode: "multiply" }}
                  />
                ) : shape === "path" && (element.d || element.path) ? (
                  <path
                    d={element.d || element.path}
                    fill={element.fill || "none"}
                    stroke={stroke}
                    strokeWidth={strokeWidth}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                ) : shape === "circle" ? (
                  <circle
                    cx={
                      x + width / 2
                    }
                    cy={
                      y + height / 2
                    }
                    r={
                      Math.min(
                        width,
                        height
                      ) / 2
                    }
                    fill={fill}
                    stroke={stroke}
                    strokeWidth={
                      strokeWidth
                    }
                  />
                ) : shape === "ellipse" ? (
                  <ellipse
                    cx={
                      x + width / 2
                    }
                    cy={
                      y + height / 2
                    }
                    rx={width / 2}
                    ry={
                      height / 2
                    }
                    fill={fill}
                    stroke={stroke}
                    strokeWidth={
                      strokeWidth
                    }
                  />
                ) : shape === "line" ||
                  shape === "arrow" ||
                  shape === "wire" ? (
                  <line
                    x1={x}
                    y1={y}
                    x2={
                      x + width
                    }
                    y2={
                      y + height
                    }
                    stroke={stroke}
                    strokeWidth={
                      strokeWidth
                    }
                    markerEnd={
                      shape === "arrow"
                        ? "url(#arrow)"
                        : undefined
                    }
                  />
                ) : (
                  <rect
                    x={x}
                    y={y}
                    width={width}
                    height={height}
                    rx={14}
                    fill={fill}
                    stroke={stroke}
                    strokeWidth={
                      strokeWidth
                    }
                  />
                )}

                {element.icon && (
                  <text
                    x={
                      x + width / 2
                    }
                    y={
                      y +
                      height / 2
                    }
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fontSize={Math.min(48, Math.max(24, height * 0.6))}
                  >
                    {element.icon}
                  </text>
                )}

                <text
                  x={
                    x + width / 2
                  }
                  y={
                    y +
                    height +
                    25
                  }
                  textAnchor="middle"
                  fontSize={20}
                  fontWeight="bold"
                  fill="#222"
                >
                  {element.label ||
                    element.name}
                </text>

                {value !== undefined &&
                  value !== null &&
                  value !== "" && (
                  <text
                    x={
                      x + width / 2
                    }
                    y={
                      y +
                      height +
                      48
                    }
                    textAnchor="middle"
                    fontSize={16}
                    fill="#555"
                  >
                    {
                      value
                    }
                  </text>
                )}
              </g>
            );
          }
        )}
      </svg>

      <div
        style={{
          position: "absolute",
          top: 25,
          width: "100%",
          textAlign: "center",
          fontSize: 38,
          fontWeight: "bold",
        }}
      >
        {title}
      </div>

      {steps.length > 0 && (
        <div
          style={{
            position: "absolute",
            bottom: 25,
            width: "100%",
            textAlign: "center",
            fontSize: 24,
            fontWeight: "bold",
          }}
        >
          {steps[
            safeStep
          ]?.title ||
            "Explaining..."}
        </div>
      )}
    </AbsoluteFill>
  );
};
export const MyComposition = () => {
  return (
    <Composition
      id="MyComp"
      component={AnimatedScene}

      defaultProps={{
        title: "MyCom Test",

        animationPlan: {
          visual_scene: {
            elements: [
              {
                name: "object1",
                shape: "circle",
                x: 150,
                y: 250,
                width: 80,
                height: 80,
                label: "Object 1"
              },
              {
                name: "object2",
                shape: "rectangle",
                x: 500,
                y: 250,
                width: 140,
                height: 80,
                label: "Object 2"
              }
            ]
          },

          steps: [
            {
              title: "Moving Object",
              action: "move",
              target: "object1",
              to: "object2"
            },
            {
              title: "Connecting Objects",
              action: "connect",
              from: "object1",
              to: "object2"
            }
          ]
        }
      }}

      durationInFrames={150}
      fps={30}
      width={1280}
      height={720}
    />
  );
};