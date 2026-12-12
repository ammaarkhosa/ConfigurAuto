import json
import secrets
from urllib.request import Request, urlopen

from app.config import settings

LOCATIONS = [
    ("portugal", "Serra da Estrela, Portugal", "mountain", "#758ca1"),
    ("japan", "Suzuka, Japan", "track", "#727389"),
    ("morocco", "Atlas foothills, Morocco", "mountain", "#bf8765"),
    ("australia", "Phillip Island, Australia", "track", "#598b99"),
    ("chile", "Atacama, Chile", "desert", "#bc7753"),
    ("canada", "Montréal, Canada", "track", "#708d77"),
]


def choose_location(history, style):
    # Oldest available locations become eligible again after a full rotation.
    if not LOCATIONS:
        return ("studio","Design studio","studio","#777f91")
    recent = list(dict.fromkeys(reversed(history)))[:len(LOCATIONS) - 1]
    available = [item for item in LOCATIONS if item[0] not in recent]
    preferred = [item for item in available if (item[2] == "track") == (style == "track")]
    return secrets.choice(preferred or available)


def sample_script(name, horsepower, language, style):
    if language == "es":
        ending = "Mi elección para una vuelta técnica." if style == "track" else "Me interesa cómo se siente en un viaje largo."
        return f"{name}. La configuración indica {horsepower} caballos. {ending}"
    ending = "My pick for a technical lap." if style == "track" else "I'd judge this one over a long afternoon behind the wheel."
    return f"{name}. This configuration lists {horsepower} horsepower. {ending}"


def generate_commentary(facts, language, style):
    prompt = {"facts": facts, "language": language, "style": style}
    data = {"model": settings.ai_model, "messages": [
        {"role": "system", "content": "Write a two-sentence fictional automotive review in the specified language and style. Use only supplied facts. Qualify opinions. Never claim to have driven the car."},
        {"role": "user", "content": json.dumps(prompt)},
    ]}
    req = Request("https://api.openai.com/v1/chat/completions", data=json.dumps(data).encode(),
                  headers={"Content-Type": "application/json", "Authorization": "Bearer " + settings.ai_api_key.get_secret_value()})
    with urlopen(req, timeout=12) as response:
        script = json.load(response)["choices"][0]["message"]["content"].strip()
    if not script:
        raise ValueError("Empty review")
    return script[:2000]
