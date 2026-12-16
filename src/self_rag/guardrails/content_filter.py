from self_rag.create_guardrail import create_guardrail

filters = [
    {
        "type": "HATE",
        "inputStrength": "HIGH",
        "outputStrength": "HIGH",
    },
    {
        "type": "INSULTS",
        "inputStrength": "MEDIUM",
        "outputStrength": "MEDIUM",
    },
    {
        "type": "SEXUAL",
        "inputStrength": "HIGH",
        "outputStrength": "HIGH",
    },
    {
        "type": "VIOLENCE",
        "inputStrength": "MEDIUM",
        "outputStrength": "MEDIUM",
    },
    {
        "type": "MISCONDUCT",
        "inputStrength": "MEDIUM",
        "outputStrength": "MEDIUM",
    },
    {
        "type": "PROMPT_ATTACK",
        "inputStrength": "LOW",
        "outputStrength": "NONE",
    },
]

for item in filters:
    item.update({
        "inputModalities": ["TEXT"],
        "outputModalities": ["TEXT"],
        "inputAction": "BLOCK",
        "outputAction": "BLOCK",
        "inputEnabled": True,
        "outputEnabled": True,

    })

content_policy_config = {
    "blockedInputMessaging": "Sorry, I cannot answer questions about this topic.",
    "blockedOutputsMessaging": "The generated response violates the content policy.",
    "contentPolicyConfig": {
          "filtersConfig": filters
    }
}

if __name__ == "__main__":
    guardrail = create_guardrail(
        name="ContentFilterGuardrail",
        description="This guardrail prevents the model from generating content that violates the content policy, including hate speech, insults, sexual content, violence, misconduct, and prompt attacks.",
        **content_policy_config,
    )
    print(
        f"Guardrail created with ID: {guardrail['guardrail_id']} and ARN: {guardrail['guardrail_arn']} and version {guardrail['version']} at {guardrail['created_at']}"
    )
