import { useEffect,useRef ,useState } from "react";
import { Player } from "@remotion/player";
import {
  AnimatedScene,
  getStepFrameDurations,
} from "../../my-video/src/Composition";

type AnimationData = {
  title?: string;
  animationPlan: any;
  animationSprite?: string | null;
  narrationLanguage: string;
};

function App() {
  const [animationData, setAnimationData] =
  useState<AnimationData | null>(null);
    const playerRef = useRef<any>(null);
    const lastSpokenStep = useRef(-1);

useEffect(() => {
  if (!animationData || !playerRef.current) return;
  lastSpokenStep.current = -1;
  const player = playerRef.current;
  const steps = animationData.animationPlan?.steps || [];
  const stepDurations = getStepFrameDurations(steps);
  let isPlaying = false;
  let currentFrame = 0;

  const speakStep = (stepIndex: number) => {
    const narration =
      steps[stepIndex]?.explanation?.trim() ||
      steps[stepIndex]?.title?.trim() ||
      "";

    if (!narration) return;

    window.parent.postMessage(
      {
        type: "REMOTION_NARRATION",
        narration,
        narrationLanguage: animationData.narrationLanguage || "en-IN",
      },
      "*"
    );
  };

  const handleFrameUpdate = ({ frame }: { frame: number }) => {
    currentFrame = frame;
    if (steps.length === 0) return;

    let stepIndex = 0;
    let stepStartFrame = 0;
    while (
      stepIndex < steps.length - 1 &&
      frame >= stepStartFrame + stepDurations[stepIndex]
    ) {
      stepStartFrame += stepDurations[stepIndex];
      stepIndex++;
    }

    if (isPlaying && stepIndex !== lastSpokenStep.current) {
      lastSpokenStep.current = stepIndex;
      speakStep(stepIndex);
    }
  };

  const handlePlay = () => {
    isPlaying = true;
    lastSpokenStep.current = -1;
    handleFrameUpdate({ frame: currentFrame });
  };

  const handlePause = () => {
    isPlaying = false;
    window.parent.postMessage({ type: "REMOTION_PAUSE" }, "*");
  };

  player.addEventListener("frameupdate", handleFrameUpdate);
  player.addEventListener("play", handlePlay);
  player.addEventListener("pause", handlePause);

  return () => {
    player.removeEventListener("frameupdate", handleFrameUpdate);
    player.removeEventListener("play", handlePlay);
    player.removeEventListener("pause", handlePause);
    window.parent.postMessage({ type: "REMOTION_STOP" }, "*");
  };
}, [animationData]);

  useEffect(() => {
    function receiveAnimation(event: MessageEvent) {
      const data = event.data;
      console.log("REMOTION RECEIVED:", data);
      console.log("MESSAGE TYPE:", data.type);
      console.log("MESSAGE ORIGIN:", event.origin);

      if (
        data?.type === "AI_TUTOR_ANIMATION_PLAN" &&
        data?.animationPlan
      ) {
        const newData = {
          title: data.title || "AI Tutor",
          animationPlan: data.animationPlan,
          animationSprite: data.animationSprite || null,
          narrationLanguage: data.narrationLanguage || "en-IN",
        };
        setAnimationData(newData);
      }
      
    }

    window.addEventListener("message", receiveAnimation);
window.parent.postMessage(
  { type: "REMOTION_READY" },
  "*"
);
    return () => {
      window.removeEventListener("message", receiveAnimation);
    };
  }, []);


  return (
    <div style={{ padding: 16 }}>
      <h1>AI Tutor Animation</h1>

      {animationData ? (
        <Player
          key={[
            animationData.title,
            JSON.stringify(animationData.animationPlan),
            animationData.animationSprite || "",
          ].join(":")}
          ref={playerRef}
          component={AnimatedScene}
          inputProps={{
            title: animationData.title,
            animationPlan: animationData.animationPlan,
            animationSprite: animationData.animationSprite,
          }}
          durationInFrames={Math.max(
            150,
            getStepFrameDurations(
              animationData.animationPlan.steps || []
            ).reduce((total, duration) => total + duration, 0)
          )}
          compositionWidth={1280}
          compositionHeight={720}
          fps={30}
          autoPlay={false}
          controls
          style={{ width: "100%", maxWidth: "900px", aspectRatio: "16 / 9" }}
          acknowledgeRemotionLicense
        />
      ) : (
        <p>Waiting for animation plan from AI Tutor...</p>
      )}
    </div>
  );
}

export default App;