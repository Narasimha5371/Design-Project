from fastapi import APIRouter
from pydantic import BaseModel

from langchain import LLMChain, PromptTemplate
from langchain.llms import OpenAI

router = APIRouter()


class TutorRequest(BaseModel):
    highlighted_text: str
    query: str


class TutorResponse(BaseModel):
    answer: str


prompt_template = """You are an AI tutor that uses the provided highlighted text as context when answering the student's query.

Context:
{highlighted_text}

Question:
{query}

Provide a clear, grounded answer using only the information above. If the answer cannot be found, say "I don't have enough information to answer that."
"""

prompt = PromptTemplate(template=prompt_template, input_variables=["highlighted_text", "query"])


@router.post("/ask", response_model=TutorResponse)
def ask_tutor(req: TutorRequest):
    llm = OpenAI(temperature=0.7)
    chain = LLMChain(llm=llm, prompt=prompt)
    answer = chain.run(highlighted_text=req.highlighted_text, query=req.query)
    return TutorResponse(answer=answer.strip())
