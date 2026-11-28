import { experimental_decide } from "ai";

const startedAt = performance.now();

const result = await experimental_decide({
  model: "typesafe-ai/jev",
  state: "I think someone used my card in Lisbon",
  questions: {
    agent: {
      type: "choice",
      instructions: "Which banking service does the customer need?",
      criteria: {
        card_fraud_report: "Someone else used the card without permission.",
        freeze_card:
          "Temporarily block a card the customer still has or may find.",
        dispute_charge:
          "The customer made a purchase and disagrees with the charge.",
      },
    },
    needs_human: {
      type: "boolean",
      instructions: "Is the customer asking for a human, or showing distress?",
    },
  },
});

const elapsedMs = Math.round(performance.now() - startedAt);

console.log(JSON.stringify(result.answers, null, 2));
console.log("model:", result.response.modelId);
console.log("elapsed ms:", elapsedMs);
