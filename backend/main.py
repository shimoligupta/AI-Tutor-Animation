from fastapi.middleware.cors import CORSMiddleware
from fastapi import FastAPI
from fastapi.responses import Response
from pydantic import BaseModel

from google import genai
from google.genai import types
from google.genai.errors import ServerError, ClientError

from dotenv import load_dotenv

import os
import time
import httpx
import json


# =========================================================
# ENVIRONMENT
# =========================================================

load_dotenv()

app = FastAPI()


# =========================================================
# CORS
# =========================================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# =========================================================
# GEMINI
# =========================================================

gemini_client = genai.Client(
    api_key=os.getenv("GEMINI_API_KEY")
)


# =========================================================
# CLOUDFLARE
# =========================================================

CLOUDFLARE_API_TOKEN = os.getenv(
    "CLOUDFLARE_API_TOKEN"
)

CLOUDFLARE_ACCOUNT_ID = os.getenv(
    "CLOUDFLARE_ACCOUNT_ID"
)


# =========================================================
# ELEVENLABS
# =========================================================

ELEVENLABS_API_KEY = os.getenv(
    "ELEVENLABS_API_KEY"
)

ELEVENLABS_VOICE_ID = os.getenv(
    "ELEVENLABS_VOICE_ID"
)


# =========================================================
# MODELS
# =========================================================

class Question(BaseModel):
    question: str


class ImageRequest(BaseModel):
    question: str
    sprite: bool = False
class VisualAnimationRequest(BaseModel):
    image_data: str
    animation_prompt: str

class SpeechRequest(BaseModel):
    text: str


# =========================================================
# HOME
# =========================================================

@app.get("/")
def home():

    return {
        "message": "AI Tutor is working!"
    }


# =========================================================
# ASK AI
# =========================================================

@app.post("/ask")
def ask_question(data: Question):

    prompt = f"""
You are an AI Tutor.

Understand the student's question carefully.

The student may ask for:
1. Normal explanation
2. Image generation
3. Animation
4. Both image and animation

IMPORTANT:
Do NOT assume every animation needs an image.

Choose the correct animation type:

- "code" → programming, DSA, algorithms, data structures,
  code execution, loops, arrays, linked lists, stacks, queues,
  trees, graphs, sorting, searching, pointers, variables, etc.

- "visual" → science, biology, physics, chemistry,
  real-world processes, diagrams, mechanisms, or concepts
  where visual objects help.

- "none" → normal explanation.

For CODE/DSA animation:

Create a UNIVERSAL animation plan.

Do NOT use topic-specific animation rules.
Do NOT assume the frontend knows what a stack, queue,
array, linked list, tree, graph, sorting algorithm, or
any other data structure is.

Instead describe the visual objects and the actions
required to explain the concept.

Every animation step MUST contain:

{{
    "title": "...",
    "explanation": "...",
    "action": "...",
    "target": "...",
    "value": null,
    "from": null,
    "to": null
}}

Use generic actions whenever appropriate:

- "create"
- "show"
- "hide"
- "move"
- "highlight"
- "unhighlight"
- "change_value"
- "compare"
- "swap"
- "connect"
- "disconnect"
- "insert"
- "remove"

The action must describe WHAT visually happens,
not the name of the data structure.

Examples:

For inserting a value:
action = "insert"

For swapping two values:
action = "swap"

For comparing two elements:
action = "compare"

For moving a pointer:
action = "move"

For changing a variable:
action = "change_value"

For connecting nodes:
action = "connect"

For every important operation, provide enough information
for the frontend to visually perform the operation.

The visual_scene must contain the actual objects needed
for the explanation.

Each element should preferably contain:

{{
    "name": "...",
    "shape": "...",
    "x": 0,
    "y": 0,
    "width": 0,
    "height": 0,
    "label": "...",
    "value": null
}}

IMPORTANT:

Do not merely describe the animation in natural language.

The animation_plan must contain executable visual actions.

The frontend must be able to interpret the same action
system for different programming and DSA questions.

For VISUAL animation:

Create a topic-specific LAYERED visual animation plan.

IMPORTANT:
Do NOT represent the visual scene only as generic
circles, rectangles, or text boxes.

The visual scene must be composed of meaningful
visual layers based on the actual topic.

Each important visual object should be represented
as a separate layer whenever independent animation
would help explain the concept.

Examples of possible layers include:

- background
- main subject
- supporting objects
- particles
- arrows
- paths
- labels
- environmental objects

These are examples only.

DO NOT hardcode these layers for any specific topic.

The layers must be selected dynamically according to
the student's actual question.

Each visual layer should contain:

{{
    "id": "unique_layer_id",
    "name": "descriptive layer name",
    "shape": "circle, ellipse, rectangle, line, arrow, or path",
    "x": 0,
    "y": 0,
    "width": 100,
    "height": 60,
    "d": "optional SVG path using 1280x720 coordinates",
    "color": "a vivid, topic-appropriate color",
    "icon": "optional short symbol",
    "label": "short student-friendly label",
    "value": null
}}

For visual animations, make the main subject a distinct layer
and set visual_scene.sprite_target to that layer's id. The
main-subject layer must describe the recognizable object that
the generated animation sprite represents, not a background,
arrow, particle, or label. Use null for code animations.

IMPORTANT:
The layer name and description must describe a real
visual object or meaningful visual component.

Do NOT create meaningless generic objects such as:

"box1"
"circle1"
"rectangle1"

unless that shape is actually meaningful to the topic.

For VISUAL science and biology scenes:
- Draw the actual topic-related structures as separate layers,
  using their correct names and spatial relationships.
- Do not use a large colored rectangle or card as a substitute
  for the main subject or its anatomy.
- Keep each structure label short and show it only once.
- When explaining a process or circulation, include clear
  directional arrow layers between the real structures and a
  small moving particle (for example blood) that follows the
  same route through consecutive "move" steps.
- Make each movement step name its source in "from", its
  destination in "to", and explain the direction in narration.
- Use scientifically correct colors and direction; do not imply
  that all blood is oxygenated or that flow reverses.
- Keep the scene uncluttered and fit all important structures
  within the 1280x720 canvas.
- If the question is about human-heart blood circulation, show
  the vena cava, right atrium, right ventricle, pulmonary artery,
  lungs, pulmonary veins, left atrium, left ventricle, and aorta
  as distinct connected structures. Animate the route in that
  order, then show oxygenated blood reaching the body.

For each animation step, use:

{{
    "title": "...",
    "explanation": "...",
    "action": "...",
    "target": "...",
    "value": null,
    "from": null,
    "to": null
}}

Visual animation may use these generic actions:

- "show"
- "hide"
- "move"
- "highlight"
- "unhighlight"
- "scale"
- "rotate"
- "fade"
- "change_value"
- "connect"
- "disconnect"

The action must describe WHAT visually happens.
For "move", set "to" to a destination layer name or an {{"x": 0, "y": 0}} position.
For "scale", set "value" to the target scale (for example 1.2).
For "rotate", set "value" to the target angle in degrees.
For "fade", set "value" to a target opacity from 0 to 1.

Examples:

A visual object appearing:
action = "show"

An object moving:
action = "move"

An important object being emphasized:
action = "highlight"

An object becoming larger:
action = "scale"

An object rotating:
action = "rotate"

An object gradually appearing:
action = "fade"

A relationship being visually represented:
action = "connect"

The animation steps must reference the actual
layer IDs or names.

IMPORTANT:
The frontend should be able to interpret the same
animation action system for different visual topics.

Do not write topic-specific frontend instructions.

Keep the complete scene available throughout the
animation.

Reveal or animate relevant layers gradually so that
the student can understand the concept step by step.

IMAGE RULE:
Set image_requested = true ONLY when the student explicitly asks
for an image, picture, diagram, illustration, etc.

ANIMATION RULE:
Set animation_requested = true when the student explicitly asks
for an animation OR when a science, biology, physics, chemistry,
or other educational process/mechanism would be clearer with
step-by-step visuals. Do not animate simple factual questions,
definitions, or answers where movement adds no value.

For programming and DSA questions, only animate when the student
explicitly asks for an animation or visual step-by-step explanation.

When generating narration, use the same language and script style
as the student's question. Set narration_language to "hi-IN" for
Hindi or Hinglish questions and "en-IN" for English questions.

If the student asks for BOTH image and animation:
set both to true.

Animation narration rules:
- Every animation step must have a clear explanation.
- Write each explanation as natural spoken narration.
- Explain what is happening visually in that step.
- Use simple language suitable for a student.
- Keep each explanation short, approximately 1–2 sentences.
- Explain the steps in the correct sequence.
- Do not repeat the same explanation across multiple steps.
- The explanation must match the visual action of its step.

Return ONLY valid JSON.

Use exactly this structure:

{{
    "topic": "main topic",

    "answer": "simple and clear explanation",

    "narration_language": "en-IN",

    "animation_requested": false,

    "animation_type": "none",

    "image_requested": false,

    "animation_plan": {{
        "visual_scene": {{
            "description": "",
            "layers": [],
            "sprite_target": null
        }},

        "steps": [
            {{
                "title": "",
                "explanation": "",
                "action": "",
                "target": "",
                "value": null,
                "from": null,
                "to": null
            }}
        ]
    }}
}}

For CODE animation, visual_scene may contain:
- code
- variables
- arrays
- nodes
- pointers
- arrows
- memory blocks
- other relevant structures.

For VISUAL animation, visual_scene should contain:
- actual topic-related objects represented as independent layers
- positions in a 1280 by 720 coordinate space
- meaningful shapes (circle, ellipse, rectangle, line, arrow, or path)
- an optional short icon, label, value, and vivid color per layer
- an SVG path in "d" for curved paths when useful
- arrows and connections only where they explain relationships

Use the same layer fields for rendering: id, name, shape, x, y,
width, height, d, color, icon, label, and value. Keep the scene
scientifically accurate, colorful, uncluttered, and understandable.
Do not use a generic image layer as a substitute for the actual
objects and relationships in the scene.

Student Question:

{data.question}
"""

    response = None

    # =====================================================
    # GEMINI REQUEST
    # =====================================================

    for attempt in range(3):

        try:

            response = gemini_client.models.generate_content(
                model="gemini-3.6-flash",
                contents=prompt
            )

            break

        except ClientError as e:

            print(
                "GEMINI CLIENT ERROR:",
                repr(e)
            )

            if getattr(e, "code", None) == 429:

                return {
                    "question": data.question,
                    "topic": "",
                    "answer": "⚠️ Gemini की free quota अभी पूरी हो गई है। थोड़ी देर बाद फिर try करें।",
                    "animation_requested": False,
                    "image_requested": False,
                    "animation_plan": {
                        "steps": []
                    }
                }

            return {
                "question": data.question,
                "topic": "",
                "answer": "⚠️ Gemini API में समस्या आ गई है।",
                "animation_requested": False,
                "image_requested": False,
                "animation_plan": {
                    "steps": []
                }
            }

        except (ServerError, httpx.ReadError) as e:

            print(
                "GEMINI SERVER ERROR:",
                repr(e)
            )

            if attempt < 2:

                wait_time = 5 * (2 ** attempt)

                time.sleep(wait_time)

            else:

                return {
                    "question": data.question,
                    "topic": "",
                    "answer": "⚠️ Gemini is temporarily busy. Please try again.",
                    "animation_requested": False,
                    "image_requested": False,
                    "animation_plan": {
                        "steps": []
                    }
                }

    # =====================================================
    # NO RESPONSE
    # =====================================================

    if response is None:

        return {
            "question": data.question,
            "topic": "",
            "answer": "⚠️ AI response नहीं मिला। Please try again.",
            "animation_requested": False,
            "image_requested": False,
            "animation_plan": {
                "steps": []
            }
        }

    # =====================================================
    # PROCESS GEMINI JSON
    # =====================================================

    try:

        raw = response.text.strip()

        # Remove markdown code fence
        if raw.startswith("```"):

            if raw.startswith("```json"):

                raw = raw[7:]

            else:

                raw = raw[3:]

            if raw.endswith("```"):

                raw = raw[:-3]

            raw = raw.strip()

        result = json.loads(raw)

        print("\n========== ANIMATION DEBUG ==========")

        print(
            "QUESTION:",
            data.question
        )

        print(
            "TOPIC:",
            result.get("topic")
        )

        print(
            "ANIMATION TYPE:",
            result.get("animation_type")
        )

        plan = result.get(
            "animation_plan",
            {}
        )

        print(
            "SCENE DESCRIPTION:",
            plan.get(
                "visual_scene",
                {}
            ).get(
                "description"
            )
        )

        print(
            "LAYERS:",
            plan.get(
                "visual_scene",
                {}
            ).get(
                "layers"
            )
        )

        print(
            "STEPS:",
            plan.get("steps")
        )

        print(
            "====================================\n"
        )

        return {
            "question": data.question,

            "topic": result.get(
                "topic",
                ""
            ),

            "answer": result.get(
                "answer",
                ""
            ),

            "narration_language": result.get(
                "narration_language",
                "en-IN"
            ),

            "animation_requested": result.get(
                "animation_requested",
                False
            ),

            "animation_type": result.get(
                "animation_type",
                "none"
            ),

            "image_requested": result.get(
                "image_requested",
                False
            ),

            "animation_plan": result.get(
                "animation_plan",
                {
                    "steps": []
                }
            )
        }

    except json.JSONDecodeError as e:

        print(
            "GEMINI JSON ERROR:",
            repr(e)
        )

        print(
            "RAW GEMINI RESPONSE:",
            response.text
        )

        return {
            "question": data.question,
            "topic": "",
            "answer": "Sorry, I couldn't process the AI response properly.",
            "narration_language": "en-IN",
            "animation_requested": False,
            "image_requested": False,
            "animation_plan": {
                "steps": []
            }
        }


# =========================================================
# UNDERSTAND IMAGE TOPIC
# =========================================================

def create_visual_prompt(topic):

    prompt = f"""
You are an expert educational visual designer.

A reference image will be provided to you.

IMPORTANT:

The reference image is ONLY a STYLE REFERENCE.

Do NOT copy the subject, topic, objects, or scientific
content from the reference image.

Use the reference image only to understand:

- educational visual style
- colorfulness
- level of detail
- composition
- illustration quality
- visual clarity
- student-friendly presentation

Now create a NEW visual specifically for the
student's current topic.

Student's request:

{topic}
IMPORTANT TOPIC RULE:

The student's current topic is the ONLY subject
that must appear in the generated visual.

CURRENT TOPIC:
{topic}

The reference image may contain completely unrelated
objects, labels, diagrams, or scientific concepts.

IGNORE all of those.

Do NOT identify the subject of the reference image.
Do NOT reproduce the reference image's subject.
Do NOT replace the current topic with anything from
the reference image.

The reference image is used ONLY for:
- color palette
- illustration style
- visual quality
- composition style
- educational presentation style

If the reference image shows a plant, use the style
but do NOT create a plant unless the current topic is
about plants.

If the current topic is projectile motion, the visual
MUST show projectile motion, such as a ball/object
following a curved trajectory under gravity.


Understand the topic first.


Decide the best visual style:

- 2D educational diagram
- 3D realistic educational illustration


If the student explicitly asks for 2D, use 2D.

If the student explicitly asks for 3D or realistic, use 3D.

If no style is requested, choose whichever explains
the topic better. When the request asks for a realistic
illustration, prefer a detailed 3D educational render.


Return ONLY valid JSON.

Use exactly this structure:

{{
    "visual_style": "2D or 3D",

    "main_subject": "main subject",

    "components": [
        "important component 1",
        "important component 2",
        "important component 3"
    ],

    "relationships": [
        "important relationship 1",
        "important relationship 2"
    ],

    "visual_prompt": "detailed image generation instructions"
}}


Rules:

- Understand the actual topic.
- Do not use a fixed template.
- Select only components relevant to the topic.
- Make the visual educational and conceptually accurate.
- Make the main subject immediately recognizable.
- For 2D, create a clean textbook-style educational diagram.
- For 3D, create realistic recognizable educational objects.
- Show relationships between important components.
- Avoid random objects.
- Avoid generic boxes unless they are actually part of the topic.
- Avoid long text inside the image.
- Do not depend on generated text labels.
- Leave space around important components for labels and arrows.
- The visual_prompt must describe one coherent educational scene.
- Do not copy the reference image's topic.
- Do not copy the reference image's objects unless they are
  genuinely required for the new topic.
"""

    try:

        # =================================================
        # REFERENCE IMAGE PATH
        # =================================================

        reference_path = os.path.abspath(
    os.path.join(
        os.path.dirname(__file__),
        "..",
        "photosynthesis_reference.jpg"
    )
)

        print(
            "REFERENCE IMAGE PATH:",
            reference_path
        )

        # =================================================
        # READ REFERENCE IMAGE
        # =================================================

        with open(
            reference_path,
            "rb"
        ) as f:

            reference_image = f.read()

        print(
            "REFERENCE IMAGE LOADED"
        )

        # =================================================
        # GEMINI WITH REFERENCE IMAGE
        # =================================================

        response = gemini_client.models.generate_content(
            model="gemini-3.6-flash",

            contents=[
                prompt,

                types.Part.from_bytes(
                    data=reference_image,
                    mime_type="image/jpg"
                )
            ]
        )

        raw = response.text.strip()

        # =================================================
        # REMOVE MARKDOWN CODE FENCE
        # =================================================

        if raw.startswith("```"):

            if raw.startswith("```json"):

                raw = raw[7:]

            else:

                raw = raw[3:]

            if raw.endswith("```"):

                raw = raw[:-3]

            raw = raw.strip()

        # =================================================
        # PARSE JSON
        # =================================================

        return json.loads(raw)

    except Exception as e:

        print(
            "VISUAL PROMPT ERROR:",
            repr(e)
        )

        # =================================================
        # SAFE FALLBACK
        # =================================================

        return {
            "visual_style": "2D",

            "main_subject": topic,

            "components": [],

            "relationships": [],

            "visual_prompt": f"""
Create one scientifically accurate educational visual.

Topic:

{topic}

General rules:

- Show the actual recognizable objects related to the topic.
- Use scientifically correct structures and relationships.
- Use a clean educational textbook style.
- Use arrows only when they explain an important relationship.
- Keep the composition simple and student-friendly.
- Avoid unrelated objects.
- Avoid decorative objects.
- Avoid long text.
- Do not turn the topic into a weapon or unrelated object.
"""
        }


# =========================================================
# GENERATE IMAGE
# =========================================================

@app.post("/generate-image")
def generate_image(data: ImageRequest):

    # =====================================================
    # CHECK CLOUDFLARE
    # =====================================================

    if not CLOUDFLARE_API_TOKEN:

        return {
            "success": False,
            "message": "Cloudflare API token नहीं मिला।"
        }

    if not CLOUDFLARE_ACCOUNT_ID:

        return {
            "success": False,
            "message": "Cloudflare Account ID नहीं मिला।"
        }

    # =====================================================
    # UNDERSTAND THE TOPIC
    # =====================================================

    visual_data = create_visual_prompt(
        data.question
    )
    print("VISUAL DATA:", visual_data)
    print("MAIN SUBJECT:", visual_data.get("main_subject"))
    print("AI VISUAL PROMPT:", visual_data.get("visual_prompt"))
    if not visual_data:

        return {
            "success": False,
            "message": "AI could not understand the topic for image generation."
        }

    visual_style = visual_data.get(
        "visual_style",
        "2D"
    )

    main_subject = visual_data.get(
        "main_subject",
        data.question
    )

    components = visual_data.get(
        "components",
        []
    )

    relationships = visual_data.get(
        "relationships",
        []
    )

    ai_visual_prompt = visual_data.get(
        "visual_prompt",
        ""
    )

    # =====================================================
    # UNIVERSAL VISUAL PROMPT
    # =====================================================

    universal_visual_prompt = f"""
Create a clean educational visual about:

{data.question}


The visual must represent the actual scientific
or educational concept described by the topic.


IMPORTANT:

- Understand the topic from its meaning,
  not just individual words.

- Show only objects that are genuinely relevant
  to the topic.

- Follow the requested visual style. For a realistic
  illustration, create a detailed 3D educational render
  with recognizable natural textures and lighting.
- Do not draw text or labels; animation labels are overlaid
  separately and must remain readable.

- Keep the composition simple and easy for a student
  to understand.

- Use scientifically correct objects and relationships.

- Use arrows only when they explain an important
  relationship or direction.

- Do not invent unrelated objects.

- Do not create decorative objects.

- Avoid large amounts of text.

- Do not generate long labels inside the image.

- Prefer symbols, arrows and simple visual representation.

- The result should look like a clean educational
  textbook illustration.

- Do not turn the concept into a weapon, missile,
  rocket, bullet, projectile, or unrelated object.
"""

    # =====================================================
    # FINAL IMAGE PROMPT
    # =====================================================

    if data.sprite:
        image_prompt = f"""
Create ONE recognizable educational object illustration.

Main subject:
{main_subject}

Topic context:
{data.question}

Visual details:
{ai_visual_prompt}

Show only the main subject as a complete, centered object. Use
a clear, slightly stylized textbook illustration with accurate
shape and recognizable details. Place it on a perfectly flat
solid background matching #eef3f8 so it blends into the
animation canvas. No scenery, extra objects, labels, text,
arrows, borders, shadows, or decorative elements. Keep the
object fully inside the frame with space around its outline.
"""
    else:
        image_prompt = f"""
Create ONE clear educational diagram.


Topic:

{data.question}


Visual style:

{visual_style}


Main subject:

{main_subject}


Important components:

{", ".join(components)}


Important relationships:

{", ".join(relationships)}


AI visual instructions:

{ai_visual_prompt}


Universal visual rules:

{universal_visual_prompt}


FINAL REQUIREMENTS:

- Understand the topic before creating the diagram.
- Show the actual important objects or concepts.
- Keep the diagram scientifically and technically accurate.
- Use a clean textbook-style educational layout.
- Show important relationships using arrows or lines when useful.
- Show movement or direction when relevant.
- Highlight important parts when helpful.
- Make the main concept immediately recognizable.
- Keep the composition simple and student-friendly.
- Do not add unrelated objects.
- Do not create a collage.
- Do not add random decorations.
- Avoid long text inside the image.
- Do not depend on generated text to explain the concept.
- Do not turn the topic into a weapon or unrelated object.
"""

    # =====================================================
    # CLOUDFLARE FLUX
    # =====================================================

    url = (
        f"https://api.cloudflare.com/client/v4/accounts/"
        f"{CLOUDFLARE_ACCOUNT_ID}/ai/run/"
        f"@cf/black-forest-labs/flux-1-schnell"
    )

    headers = {
        "Authorization":
            f"Bearer {CLOUDFLARE_API_TOKEN}",

        "Content-Type":
            "application/json"
    }

    payload = {
        "prompt":
            image_prompt[:2000],

        "steps":
            4
    }

    # =====================================================
    # SEND IMAGE REQUEST
    # =====================================================

    try:

        response = httpx.post(
            url,
            headers=headers,
            json=payload,
            timeout=120
        )

        response.raise_for_status()

        result = response.json()

        # =================================================
        # CLOUDFLARE RESPONSE CHECK
        # =================================================

        if not result.get(
            "success",
            False
        ):

            return {
                "success": False,

                "message":
                    "Cloudflare image generation failed.",

                "details":
                    result
            }

        image_base64 = (
            result
            .get("result", {})
            .get("image")
        )

        if not image_base64:

            return {
                "success": False,

                "message":
                    "Cloudflare ने image वापस नहीं भेजी।"
            }

        image_data = (
            "data:image/png;base64,"
            + image_base64
        )

        return {
            "success": True,

            "image_data":
                image_data
        }

    except httpx.HTTPStatusError as e:

        return {
            "success": False,

            "message":
                "Cloudflare API error.",

            "details":
                e.response.text
        }

    except Exception as e:

        print(
            "IMAGE GENERATION ERROR:",
            repr(e)
        )

        return {
            "success": False,

            "message":
                "Image generation में error आया।",

            "details":
                str(e)
        }
@app.post("/generate-visual-animation")
def generate_visual_animation(data: VisualAnimationRequest):

    if not CLOUDFLARE_API_TOKEN:
        return {
            "success": False,
            "message": "Cloudflare API token नहीं मिला।"
        }

    if not CLOUDFLARE_ACCOUNT_ID:
        return {
            "success": False,
            "message": "Cloudflare Account ID नहीं मिला।"
        }

    try:

        image_data = data.image_data

        # data:image/png;base64,... से केवल base64 हिस्सा निकालना
        if "," in image_data:
            image_data = image_data.split(",", 1)[1]

        url = (
            f"https://api.cloudflare.com/client/v4/accounts/"
            f"{CLOUDFLARE_ACCOUNT_ID}/ai/run"
        )

        headers = {
            "Authorization": f"Bearer {CLOUDFLARE_API_TOKEN}",
            "Content-Type": "application/json"
        }

        payload = {
            "model": "black-forest-labs/flux-3-video",
            "input": {
                "mode": "i2v",
                "prompt": data.animation_prompt,
                "keyframes": image_data,
                "duration": 5,
                "resolution": "hd",
                "generate_audio": False
            }
        }

        response = httpx.post(
            url,
            headers=headers,
            json=payload,
            timeout=300
        )

        result = response.json()

        print("FLUX VIDEO RESPONSE:", result)

        if not response.is_success:
            return {
                "success": False,
                "message": "Video generation failed.",
                "details": result
            }

        video_url = result.get("result", {}).get("video")

        if not video_url:
            return {
                "success": False,
                "message": "Video URL नहीं मिला।",
                "details": result
            }

        return {
            "success": True,
            "video_url": video_url
        }

    except Exception as e:

        print("VIDEO GENERATION ERROR:", str(e))

        return {
            "success": False,
            "message": str(e)
        }

# =========================================================
# ELEVENLABS TEXT TO SPEECH
# =========================================================

@app.post("/speak")
def speak_text(data: SpeechRequest):

    # =====================================================
    # CHECK API KEY
    # =====================================================

    if not ELEVENLABS_API_KEY:

        return {
            "success": False,

            "message":
                "ElevenLabs API key नहीं मिली।"
        }

    if not ELEVENLABS_VOICE_ID:

        return {
            "success": False,

            "message":
                "ElevenLabs Voice ID नहीं मिली।"
        }

    # =====================================================
    # ELEVENLABS URL
    # =====================================================

    url = (
        f"https://api.elevenlabs.io/v1/text-to-speech/"
        f"{ELEVENLABS_VOICE_ID}"
        f"?output_format=mp3_44100_128"
    )

    headers = {
        "xi-api-key":
            ELEVENLABS_API_KEY,

        "Content-Type":
            "application/json"
    }

    payload = {
        "text":
            data.text,

        "model_id":
            "eleven_multilingual_v2"
    }

    # =====================================================
    # GENERATE VOICE
    # =====================================================

    try:

        response = httpx.post(
            url,
            headers=headers,
            json=payload,
            timeout=120
        )

        if response.status_code != 200:

            return {
                "success": False,

                "message":
                    "ElevenLabs API में error आया।",

                "details":
                    response.text
            }

        return Response(
            content=response.content,
            media_type="audio/mpeg"
        )

    except Exception as e:

        return {
            "success": False,

            "message":
                "Voice generate नहीं हो पाई।",

            "details":
                str(e)
        }