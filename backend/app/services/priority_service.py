from typing import Optional, List, Dict, Any
from app.models.email import EmailMessage
from app.schemas.analysis import StructuredAIOutput

class PriorityService:
    """
    Hybrid Priority Scoring Engine:
    Combines rule-based contextual indicators (0-75 pts) + AI semantic signal (0-25 pts)
    to calculate a reliable 0-100 score and categorical level.
    """

    @staticmethod
    def calculate_priority(
        message: EmailMessage,
        ai_output: StructuredAIOutput,
        has_parsed_deadline: bool = False
    ) -> Dict[str, Any]:
        score = 0
        reasons = []

        # 1. Deadline urgency (0 - 25 points)
        if ai_output.deadlines or ai_output.primary_category == "DEADLINE":
            if has_parsed_deadline:
                score += 25
                reasons.append("Contains explicit deadline")
            else:
                score += 18
                reasons.append("Mentions time-sensitive deadline")

        # 2. Need reply (0 - 20 points)
        if ai_output.need_reply or "NEED_REPLY" in ai_output.secondary_categories:
            score += 20
            reasons.append("Reply explicitly required")

        # 3. Task / approval required (0 - 15 points)
        if ai_output.primary_category in ["TASK", "APPROVAL"] or "TASK" in ai_output.secondary_categories:
            score += 15
            reasons.append("Action item or approval requested")

        # 4. Sender importance / Domain (0 - 10 points)
        sender = (message.sender or "").lower()
        if any(d in sender for d in [".edu", ".gov", "boss", "admin", "lead", "manager"]):
            score += 10
            reasons.append("High importance sender domain/role")

        # 5. User starred indicator (0 - 10 points)
        if message.is_starred:
            score += 10
            reasons.append("Starred by user")

        # 6. AI Semantic Signal (0 - 20 points based on ai_output.priority_ai_signal)
        ai_signal_points = int(min(max(ai_output.priority_ai_signal, 0.0), 1.0) * 20)
        score += ai_signal_points

        # Category deductions for promotions/fyi
        if ai_output.primary_category == "PROMOTION":
            score = min(score, 15)
            reasons = ["Promotional newsletter"]
        elif ai_output.primary_category == "SPAM_OR_LOW_PRIORITY":
            score = min(score, 10)
            reasons = ["Low priority or automated notice"]

        # Clamp score between 0 and 100
        final_score = max(0, min(100, score))

        # Map to level
        if final_score >= 80:
            level = "CRITICAL"
        elif final_score >= 60:
            level = "HIGH"
        elif final_score >= 30:
            level = "MEDIUM"
        else:
            level = "LOW"

        reason_str = "; ".join(reasons) if reasons else "Standard incoming email."

        return {
            "score": final_score,
            "level": level,
            "reason": reason_str,
        }
