import re
from typing import Tuple

from app.schemas.sign import ISLSignDemo

# Curated, validated starter Indian Sign Language (ISL) vocabulary.
# Sign Bridge explicitly limits text/speech-to-sign demonstrations to these
# validated entries rather than claiming full arbitrary ISL translation.
VALIDATED_ISL_LIBRARY: list[ISLSignDemo] = [
    ISLSignDemo(
        sign_id="isl_hello",
        gloss="HELLO / NAMASTE",
        display_title="Hello / Namaste",
        category="Greetings",
        handshape="Open palm raised near shoulder or both palms pressed together",
        steps=[
            "Raise your dominant open palm beside your forehead/shoulder (or press both palms at chest level for Namaste).",
            "Keep all five fingers extended gently.",
            "Give a small forward wave or slight nod.",
        ],
        aliases=["hello", "hi", "hey", "namaste", "greetings"],
        gesture_pose_key="open_palm",
        supported_for_recognition=True,
    ),
    ISLSignDemo(
        sign_id="isl_thank_you",
        gloss="THANK YOU",
        display_title="Thank You",
        category="Greetings",
        handshape="Flat open hand starting near chin",
        steps=[
            "Touch your fingertips lightly to your chin with palm facing inward.",
            "Move the hand forward and slightly downward toward the listener.",
        ],
        aliases=["thank you", "thanks", "thank", "dhanyawad", "shukriya"],
        gesture_pose_key="chin_forward",
        supported_for_recognition=False,
    ),
    ISLSignDemo(
        sign_id="isl_please",
        gloss="PLEASE",
        display_title="Please",
        category="Greetings",
        handshape="Flat palm over center of chest",
        steps=[
            "Place your open flat palm against the center of your chest.",
            "Move the palm in one gentle circular motion.",
        ],
        aliases=["please", "kindly"],
        gesture_pose_key="chest_circle",
        supported_for_recognition=False,
    ),
    ISLSignDemo(
        sign_id="isl_sorry",
        gloss="SORRY",
        display_title="Sorry",
        category="Greetings",
        handshape="Closed fist on chest",
        steps=[
            "Form a gentle closed fist and place it over your chest.",
            "Rotate the fist in a small circle to express apology.",
        ],
        aliases=["sorry", "apologize", "excuse me"],
        gesture_pose_key="fist",
        supported_for_recognition=False,
    ),
    ISLSignDemo(
        sign_id="isl_yes",
        gloss="YES / GOOD",
        display_title="Yes / Good",
        category="Greetings",
        handshape="Thumbs up with other fingers curled",
        steps=[
            "Curl all four fingers into the palm.",
            "Extend the thumb clearly upward (or nod gently once).",
        ],
        aliases=["yes", "yeah", "ok", "okay", "good", "fine", "haan"],
        gesture_pose_key="thumbs_up",
        supported_for_recognition=True,
    ),
    ISLSignDemo(
        sign_id="isl_no",
        gloss="NO / STOP",
        display_title="No",
        category="Greetings",
        handshape="Closed fist or index side-to-side",
        steps=[
            "Hold a closed fist (or extend index and middle fingers together) at chest level.",
            "Give one firm sideward shake.",
        ],
        aliases=["no", "not", "nahi", "stop", "zero"],
        gesture_pose_key="fist",
        supported_for_recognition=True,
    ),
    ISLSignDemo(
        sign_id="isl_help",
        gloss="HELP",
        display_title="Help",
        category="Emergency",
        handshape="Thumbs-up / Y-hand resting on open palm",
        steps=[
            "Hold your non-dominant hand flat, palm facing up.",
            "Place your dominant hand (thumbs-up or call handshape) on top and lift both slightly upward.",
        ],
        aliases=["help", "assist", "support", "emergency", "madad"],
        gesture_pose_key="call_hand",
        supported_for_recognition=True,
    ),
    ISLSignDemo(
        sign_id="isl_doctor",
        gloss="DOCTOR",
        display_title="Doctor / Medical",
        category="Emergency",
        handshape="Index & middle fingertips tapping inner wrist",
        steps=[
            "Hold your non-dominant wrist with palm facing up.",
            "Tap the inner wrist twice with two fingers of your dominant hand (pulse gesture).",
        ],
        aliases=["doctor", "hospital", "clinic", "nurse"],
        gesture_pose_key="two_fingers",
        supported_for_recognition=False,
    ),
    ISLSignDemo(
        sign_id="isl_medicine",
        gloss="MEDICINE",
        display_title="Medicine",
        category="Emergency",
        handshape="Middle/index finger stirring on open palm",
        steps=[
            "Hold one flat palm open facing upward.",
            "Use the middle fingertip of the other hand to make a small stirring motion on the palm.",
        ],
        aliases=["medicine", "tablet", "pill", "dawai"],
        gesture_pose_key="open_palm",
        supported_for_recognition=False,
    ),
    ISLSignDemo(
        sign_id="isl_water",
        gloss="WATER",
        display_title="Water",
        category="Daily Needs",
        handshape="Three fingers (W-shape) or thumb-to-lips drinking motion",
        steps=[
            "Form a 'C' or thumb-up shape near your chin/lips (or tap chin with index finger).",
            "Tilt slightly toward your mouth as if sipping water.",
        ],
        aliases=["water", "drink", "thirsty", "paani"],
        gesture_pose_key="three_fingers",
        supported_for_recognition=True,
    ),
    ISLSignDemo(
        sign_id="isl_food",
        gloss="FOOD / EAT",
        display_title="Food / Eat",
        category="Daily Needs",
        handshape="Pinched fingertips brought toward mouth",
        steps=[
            "Bring all five fingertips together into a pinched bundle.",
            "Move the bundle gently toward your mouth twice.",
        ],
        aliases=["food", "eat", "hungry", "meal", "khana"],
        gesture_pose_key="pinch",
        supported_for_recognition=False,
    ),
    ISLSignDemo(
        sign_id="isl_family",
        gloss="FAMILY / HOME",
        display_title="Home / Family",
        category="Daily Needs",
        handshape="Fingertips touching to form a roof peak",
        steps=[
            "Touch fingertips of both hands together at cheek level to form a triangle roof.",
            "Move hands slightly apart toward your cheek.",
        ],
        aliases=["home", "house", "family", "ghar"],
        gesture_pose_key="roof",
        supported_for_recognition=False,
    ),
    ISLSignDemo(
        sign_id="isl_one",
        gloss="ONE (1)",
        display_title="Number One (1)",
        category="Numbers",
        handshape="Index finger extended upward",
        steps=[
            "Keep thumb, middle, ring, and pinky fingers curled.",
            "Point your index finger straight upward.",
        ],
        aliases=["one", "1"],
        gesture_pose_key="one_finger",
        supported_for_recognition=True,
    ),
    ISLSignDemo(
        sign_id="isl_two",
        gloss="TWO (2)",
        display_title="Number Two (2)",
        category="Numbers",
        handshape="Index and middle fingers extended",
        steps=[
            "Extend your index and middle fingers in a 'V' shape.",
            "Keep ring finger, pinky, and thumb folded.",
        ],
        aliases=["two", "2"],
        gesture_pose_key="two_fingers",
        supported_for_recognition=True,
    ),
    ISLSignDemo(
        sign_id="isl_three",
        gloss="THREE (3)",
        display_title="Number Three (3)",
        category="Numbers",
        handshape="Index, middle, and ring fingers extended",
        steps=[
            "Extend index, middle, and ring fingers upward.",
            "Hold pinky down with your thumb.",
        ],
        aliases=["three", "3"],
        gesture_pose_key="three_fingers",
        supported_for_recognition=True,
    ),
    ISLSignDemo(
        sign_id="isl_four",
        gloss="FOUR (4)",
        display_title="Number Four (4)",
        category="Numbers",
        handshape="Four fingers extended, thumb tucked",
        steps=[
            "Extend index, middle, ring, and pinky fingers.",
            "Tuck your thumb across the palm.",
        ],
        aliases=["four", "4"],
        gesture_pose_key="four_fingers",
        supported_for_recognition=True,
    ),
]

# Build lookup index supporting multi-word aliases (e.g. "thank you", "excuse me")
_ALIAS_MAP: dict[str, ISLSignDemo] = {}
for _sign in VALIDATED_ISL_LIBRARY:
    for _alias in _sign.aliases:
        _ALIAS_MAP[_alias.lower()] = _sign

_STOP_WORDS = {"i", "am", "is", "are", "the", "a", "an", "to", "for", "of", "and", "please"}


def match_validated_isl_text(text: str) -> Tuple[list[ISLSignDemo], list[str], bool, str]:
    """
    Matches typed or transcribed text against the validated ISL starter vocabulary.
    Returns (matched_signs, unsupported_tokens, is_partial_match, coverage_notice).
    """
    normalized = re.sub(r"[^\w\s]", " ", text.lower()).strip()
    tokens = [tok for tok in normalized.split() if tok]

    matched: list[ISLSignDemo] = []
    unsupported: list[str] = []

    idx = 0
    while idx < len(tokens):
        # Check two-word phrase match first (e.g., "thank you", "excuse me")
        if idx + 1 < len(tokens):
            bigram = f"{tokens[idx]} {tokens[idx + 1]}"
            if bigram in _ALIAS_MAP:
                matched.append(_ALIAS_MAP[bigram])
                idx += 2
                continue

        tok = tokens[idx]
        if tok in _ALIAS_MAP:
            matched.append(_ALIAS_MAP[tok])
        elif tok not in _STOP_WORDS:
            unsupported.append(tok)
        idx += 1

    # Deduplicate unsupported words while preserving order
    seen_unsupported: list[str] = []
    for u in unsupported:
        if u not in seen_unsupported:
            seen_unsupported.append(u)

    is_partial = len(seen_unsupported) > 0
    if not matched and seen_unsupported:
        notice = (
            f"None of these words are in our validated {len(VALIDATED_ISL_LIBRARY)}-sign ISL "
            f"starter library: {', '.join(seen_unsupported)}. Sign Bridge does not claim full "
            "arbitrary ISL translation."
        )
    elif is_partial:
        notice = (
            f"Matched {len(matched)} validated ISL sign(s). Unsupported words skipped: "
            f"{', '.join(seen_unsupported)} (bounded starter ISL vocabulary)."
        )
    elif matched:
        notice = (
            f"All {len(matched)} sign(s) matched from the validated {len(VALIDATED_ISL_LIBRARY)}-sign "
            "ISL starter vocabulary."
        )
    else:
        notice = "Enter a phrase or word from the validated ISL vocabulary."

    return matched, seen_unsupported, is_partial, notice
