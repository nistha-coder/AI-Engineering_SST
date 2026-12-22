import { ChatGoogle } from "@langchain/google";

// Gemini has rejected tools whose parameters are an object with no properties
// ("should be non-empty for OBJECT type"), so omit "parameters" for no-argument tools.
// The Zod schemas stay z.object({}); only the outgoing request changes.
export class GeminiModel extends ChatGoogle {
  constructor(fields) {
    super(fields);

    // The request is built by the model's internal API handler, so wrap it there.
    const handler = this.apiHandler;
    const build = handler.invocationParams.bind(handler);

    handler.invocationParams = (options) => {
      const params = build(options);

      for (const group of params.tools ?? []) {
        for (const declaration of group.functionDeclarations ?? []) {
          if (declaration.parameters && !Object.keys(declaration.parameters.properties ?? {}).length) {
            delete declaration.parameters;
          }
        }
      }

      return params;
    };
  }
}
