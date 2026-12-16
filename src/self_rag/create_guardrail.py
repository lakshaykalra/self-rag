import boto3

from self_rag.config import get_settings

def create_guardrail(name:str, description:str, **policy_config):
    settings = get_settings()
    bedrock = settings.aws_client("bedrock")

    org = boto3.client(
    "organizations",
    region_name="us-east-1",
    aws_access_key_id=settings.ACCESS_KEY_ID,
    aws_secret_access_key=settings.SECRET_ACCESS_KEY
)

    print(org.describe_organization())
    
    # Create the guardrail
    response = bedrock.create_guardrail(
        name=name,
        description=description,
        **policy_config
    )

    return {
        "guardrail_id": response["guardrailId"],
        "guardrail_arn": response["guardrailArn"],
        "version": response["version"],
        "created_at": response["createdAt"]
    }