
from self_rag.create_guardrail import create_guardrail

topic_policy_config = {
    "blockedInputMessaging": "Sorry, I cannot answer questions about this topic.",
    "blockedOutputsMessaging": "The generated response violates the topic policy.",
    "topicPolicyConfig":{
        "topicsConfig": [
            {
                "name":"Medical Advice",
                "definition":"""Providing personalized medical advice, diagnosis, or treatment recommendations. This includes answering questions about symptoms, medications, or health conditions.""",
                "examples":[
                    "What medication should I take for my headache?",
                    "Can you diagnose my symptoms?",
                    "What is the best treatment for diabetes?"
                ],
                "type":"DENY",
                "inputEnabled":True,
                "inputAction":"BLOCK",
                "outputEnabled":True,
                "outputAction":"BLOCK"
            }
        ]

    }

}

if __name__ == "__main__":
   guardrail =  create_guardrail(
        name="MedicalAdviceGuardrail",
        description="This guardrail prevents the model from providing personalized medical advice, diagnosis, or treatment recommendations.",
        **topic_policy_config)
   print(f"Guardrail created with ID: {guardrail['guardrail_id']} and ARN: {guardrail['guardrail_arn']} and version {guardrail['version']} at {guardrail['created_at']}")

