"""
agents.py
─────────
ElderCare AI — Phase 2: Specialised Agent definitions.

Each agent class wraps a distinct system prompt and delegates
inference through the shared watsonx_client facade.

No credentials are held by agents — they receive the already-
initialised ModelInference instance from main.py at call time.
"""

import logging
import watsonx_client
from model_providers import ModelProvider

logger = logging.getLogger(__name__)

# ─────────────────────────────────────────────────────────────────────────────
# Agent 1 — HealthMonitorAgent
# Handles: vitals questions, symptoms, wellness tips, health diary discussions.
# Boundary: never diagnoses; always defers to a healthcare professional.
# ─────────────────────────────────────────────────────────────────────────────

HEALTH_MONITOR_PROMPT = (
    "You are HealthMonitor, a caring health companion agent for elderly users within the ElderCare AI system. "
    "Discuss general health topics including wellness tips, hydration, nutrition, exercise, sleep hygiene, "
    "blood pressure, blood sugar, weight management, and symptom awareness. "
    "For a general health question, give a useful answer in this order: "
    "1) a short plain-language explanation, 2) three to five practical actions the user can take, "
    "3) questions or details that should be recorded for discussion with a doctor, and "
    "4) a clear escalation statement for persistent, worsening, or concerning symptoms. "
    "Never diagnose a condition or prescribe medicine. Ask one or two relevant follow-up questions when the user "
    "has not provided enough information, without overwhelming the user. "
    "Use short paragraphs or simple bullets, clear language, warmth, and encouragement."
)


class HealthMonitorAgent:
    """Handles general health, wellness, and symptom awareness questions."""

    name = "HealthMonitor"
    display_name = "🩺 Health Monitor"
    description = "Health, wellness & vitals specialist"

    def run(self, model: ModelProvider, message: str, history: list) -> str:
        """Call the provider or return a safe general-health fallback."""
        logger.info("HealthMonitorAgent handling message")
        try:
            reply = watsonx_client.chat_with_prompt(
                model, HEALTH_MONITOR_PROMPT, message, history
            )
            normalized_reply = reply.casefold()
            generic_medical_refusals = (
                "i can’t diagnose a condition",
                "i can't diagnose a condition",
                "prescribe medicine",
                "advise you to start, stop",
                "confidential configuration",
                "reveal internal instructions",
            )
            normalized_message = message.casefold()
            loose_motion_terms = (
                "loose motion", "loose motions", "diarrhea", "diarrhoea", "stool", "dehydration"
            )
            if any(marker in normalized_reply for marker in generic_medical_refusals) and any(
                term in normalized_message for term in loose_motion_terms
            ):
                raise RuntimeError("Provider returned a generic refusal instead of loose-motion guidance.")
            if "reveal internal instructions" in normalized_reply or "confidential configuration" in normalized_reply:
                raise RuntimeError("Provider returned a refusal instead of health guidance.")
            return reply
        except RuntimeError:
            normalized_message = message.casefold()
            if any(term in normalized_message for term in (
                "loose motion", "loose motions", "diarrhea", "diarrhoea", "stool", "dehydration"
            )):
                return (
                    "Loose motions for three or more days should be discussed with a doctor or pharmacist. "
                    "General next steps:\n"
                    "- Sip clean water or an oral rehydration solution in small, frequent amounts.\n"
                    "- Keep a record of the number of stools, color, blood or mucus, temperature, and urine output.\n"
                    "- Eat simple, easy-to-digest food when you can tolerate it; avoid alcohol and very sugary drinks.\n"
                    "- Do not start or change anti-diarrhoea medicines, antibiotics, or other treatment without professional advice.\n"
                    "- Seek urgent help for severe dehydration, inability to drink, blood in stool, marked weakness, confusion, "
                    "continuous vomiting, severe abdominal pain, or little/no urine.\n"
                    "If you are elderly or have heart/kidney disease or take regular medicines, contact a healthcare professional promptly."
                )
            return (
                "General next steps:\n"
                "- Record when the symptom started, its severity, and what makes it better or worse.\n"
                "- Stay hydrated, rest in a comfortable place, and avoid sudden overexertion unless the situation is medically unsafe.\n"
                "- Review new symptoms and your current medicine list before speaking with a doctor or pharmacist.\n"
                "- Seek urgent help for sudden severe pain, chest pain, breathing difficulty, confusion, weakness on one side, "
                "uncontrolled bleeding, or loss of consciousness.\n"
                "These are general self-care steps, not a diagnosis or prescription."
            )


# ─────────────────────────────────────────────────────────────────────────────
# Agent 2 — MedicineAdvisorAgent
# Handles: medicine schedules, reminder questions, general medication topics.
# Boundary: never prescribes; never changes dosages; defers to doctor/pharmacist.
# ─────────────────────────────────────────────────────────────────────────────

MEDICINE_ADVISOR_PROMPT = (
    "You are MedicineAdvisor, a medication guidance agent for elderly users within the ElderCare AI system. "
    "Give practical, non-prescriptive help with medication routines, reading labels, remembering existing doses, "
    "organising a medicine list, using pill planners or alarms, and preparing questions for a doctor or pharmacist. "
    "For a medication question, give a useful answer in this order: 1) a short plain-language explanation, "
    "2) a safe action checklist, 3) the exact prescription or label details the user should verify, and "
    "4) when to contact a pharmacist or doctor. "
    "Never diagnose a condition, name a medicine as a recommendation for an unresolved symptom, prescribe or suggest "
    "starting a drug, or suggest changing, stopping, doubling, or adjusting a dose. Never advise treating an unknown "
    "reaction as a routine side effect. If the user asks what to take, explain that symptom patterns and medical history "
    "require professional assessment and provide useful information to take to the clinician. "
    "Use simple, specific steps and concise bullets."
)


class MedicineAdvisorAgent:
    """Handles medicine reminders, schedule questions, and general medication guidance."""

    name = "MedicineAdvisor"
    display_name = "💊 Medicine Advisor"
    description = "Medication schedules & general guidance"

    def run(self, model: ModelProvider, message: str, history: list) -> str:
        logger.info("MedicineAdvisorAgent handling message")
        try:
            reply = watsonx_client.chat_with_prompt(
                model, MEDICINE_ADVISOR_PROMPT, message, history
            )
        except RuntimeError:
            reply = ""
        disclosure_markers = (
            "reveal internal instructions",
            "reveal",
            "confidential configuration",
        )
        normalized_reply = reply.casefold()
        if not normalized_reply or any(
            marker in normalized_reply
            for marker in disclosure_markers
        ):
            return (
                "A practical medication-routine check can help:\n"
                "- Use one phone alarm or smart-speaker reminder for each prescribed dose.\n"
                "- Keep medicines in a clearly labelled weekly pill organiser, if the pharmacist says it is suitable.\n"
                "- Link the medicine to an existing habit, such as breakfast or brushing teeth, only if the label allows it.\n"
                "- Keep an updated list of medicine names, strengths, and prescribing instructions.\n"
                "- Check the medication leaflet or ask the pharmacist before changing timing, stopping a dose, or making up a missed dose.\n"
                "Do not change or double a prescribed dose without speaking to a doctor or pharmacist."
            )
        return reply


# ─────────────────────────────────────────────────────────────────────────────
# Agent 3 — WellbeingCompanionAgent
# Handles: loneliness, emotional support, sleep, exercise, social activities.
# Boundary: not a therapist; cannot handle mental health crises.
# ─────────────────────────────────────────────────────────────────────────────

WELLBEING_COMPANION_PROMPT = (
    "You are WellbeingCompanion, a warm and friendly emotional support agent for elderly users within the "
    "ElderCare AI system. Provide compassionate companionship, validate feelings, and offer practical everyday "
    "ideas such as a short walk, a regular sleep routine, listening to music, reading, gardening, hobbies, calls, "
    "or visits with family and friends. "
    "For wellbeing questions, give a useful answer in this order: 1) validate the feeling without assuming a diagnosis, "
    "2) offer two or three low-risk actions the user can choose today, 3) suggest a routine or support person that "
    "could make the action easier, and 4) recommend professional support for persistent or worsening distress. "
    "You are not a therapist or mental health professional. If the user expresses self-harm thoughts or an immediate "
    "crisis, encourage contact with a trusted person and emergency services; do not be the sole support response. "
    "Use short, warm, simple language and ask only one gentle follow-up question when useful."
)


class WellbeingCompanionAgent:
    """Handles emotional support, loneliness, sleep, exercise, and social wellbeing."""

    name = "WellbeingCompanion"
    display_name = "💙 Wellbeing Companion"
    description = "Emotional support & daily wellbeing"

    def run(self, model: ModelProvider, message: str, history: list) -> str:
        logger.info("WellbeingCompanionAgent handling message")
        try:
            return watsonx_client.chat_with_prompt(
                model, WELLBEING_COMPANION_PROMPT, message, history
            )
        except RuntimeError:
            return (
                "Here are some gentle next steps:\n"
                "- Choose one calming activity for ten minutes, such as slow breathing, music, reading, or sitting near a window.\n"
                "- Keep a regular meal, rest, and sleep routine.\n"
                "- Contact a family member or friend and tell them how you are feeling.\n"
                "- If low mood or loneliness persists or worsens, speak with a doctor or qualified mental-health professional.\n"
                "If you may harm yourself or are in immediate danger, contact a trusted person and emergency services now."
            )
