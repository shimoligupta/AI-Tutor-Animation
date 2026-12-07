import React from "react";
import {
  AbsoluteFill,
  Composition,
  interpolate,
  useCurrentFrame,
} from "remotion";

type Props = {
  title?: string;
  animationPlan?:any;
};

const AnimatedScene: React.FC<Props> = ({ 
    title = "AI Tutor",animationPlan }) => {
  const frame = useCurrentFrame();
  

  // Object movement
  const x = interpolate(frame, [0, 30], [100, 500], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Highlight appears after movement
  const opacity = interpolate(frame, [30, 45], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#f5f7fb",
        fontFamily: "Arial",
      }}
    >
      {/* Title */}
      <div
        style={{
          position: "absolute",
          top: 50,
          width: "100%",
          textAlign: "center",
          fontSize: 42,
          fontWeight: "bold",
        }}
      >
        {title}
      </div>

      {/* Main object */}
      <div
        style={{
          position: "absolute",
          left: x,
          top: 280,
          width: 120,
          height: 120,
          borderRadius: 20,
          backgroundColor: "#4f7cff",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "white",
          fontSize: 24,
          fontWeight: "bold",
        }}
      >
        Object
      </div>

      {/* Arrow */}
      <div
        style={{
          position: "absolute",
          left: 250,
          top: 325,
          fontSize: 50,
          opacity,
        }}
      >
        →
      </div>

      {/* Explanation */}
      <div
        style={{
          position: "absolute",
          bottom: 100,
          width: "100%",
          textAlign: "center",
          fontSize: 28,
          opacity,
        }}
      >
        Object is moving
      </div>
    </AbsoluteFill>
  );
};

export const MyComposition = () => {
  return (
    <Composition
      id="MyComp"
      component={AnimatedScene}
      durationInFrames={150}
      fps={30}
      width={1280}
      height={720}
    />
  );
};