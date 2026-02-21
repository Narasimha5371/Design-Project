from langchain import LLMChain, PromptTemplate
from langchain.llms import OpenAI
import json

# prompt template to force strict JSON structure
template = """You are an educational content generator.

Given the following topic or transcript:
{input_text}

Produce a JSON object with the following structure exactly:
{
  "markdown_text": "<detailed explanation in markdown with math formulas wrapped in $$ or $ delimiters>",
  "flashcards": [
      {"question": "...", "answer": "..."},
      ...
  ],
  "dynamic_quiz": [
      {
          "question": "...",
          "choices": ["A","B","C","D"],
          "correct_choice": "...",
          "rationale": "..."
      },
      ...
  ]
}

Constraints:
- Always output valid JSON.
- Math formulas must be in $$...$$ or $...$.
- Do not add any extraneous keys or text outside the JSON.
- Provide exactly 5 multiple-choice questions in dynamic_quiz.
- Rationale should explain why the correct answer is right.

Return only the JSON object. Do not prepend or append any explanation.
"""

prompt = PromptTemplate(template=template, input_variables=["input_text"])


def generate_content(input_text: str) -> dict:
    """Generate educational content from a topic/transcript.

    Returns the parsed JSON structure.
    """
    llm = OpenAI(temperature=0.7)
    chain = LLMChain(llm=llm, prompt=prompt)
    result = chain.run(input_text=input_text)
    # attempt to load JSON; downstream code should handle errors
    return json.loads(result)
