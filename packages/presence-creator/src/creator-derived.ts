import { applyTextSteps, TEXT_STEPS_MAX, textStepValid } from "./creator-text-steps";
import type { CreatorPage, CreatorSource, CreatorVariable } from "./creator-types";

export const DERIVED_DEPTH_MAX = 4;

export type DerivedProblem = "source" | "cycle" | "depth" | "steps";

type Derived = CreatorVariable & {
  source: Extract<
    CreatorSource,
    {
      kind: "derived";
    }
  >;
};

export const isDerived = (variable: CreatorVariable): variable is Derived => variable.source.kind === "derived";

export const isImageSource = (source: CreatorSource): boolean =>
  source.kind === "element" ? source.read === "image" : source.kind === "meta" && source.property === "og:image";

export const isLinkSource = (source: CreatorSource): boolean => source.kind === "element" && source.read === "link";

const findVariable = (page: CreatorPage, id: string): CreatorVariable | undefined => page.variables.find((variable) => variable.id === id);

type Chain = {
  root?: CreatorVariable;
  problem?: DerivedProblem;
};

const followChain = (page: CreatorPage, variable: CreatorVariable): Chain => {
  const seen = new Set<string>();
  let current = variable;

  while (isDerived(current)) {
    if (seen.has(current.id)) return {
      problem: "cycle"
    };

    seen.add(current.id);

    if (seen.size > DERIVED_DEPTH_MAX) return {
      problem: "depth"
    };

    const next = findVariable(page, current.source.from);

    if (!next) return {
      problem: "source"
    };

    current = next;
  }

  return {
    root: current
  };
};

export const rootVariable = (page: CreatorPage, variable: CreatorVariable): CreatorVariable | undefined => followChain(page, variable).root;

export const derivedProblem = (page: CreatorPage, variable: CreatorVariable): DerivedProblem | null => {
  if (!isDerived(variable)) return null;

  const { problem } = followChain(page, variable);

  if (problem) return problem;

  return variable.source.steps.length > TEXT_STEPS_MAX || !variable.source.steps.every(textStepValid) ? "steps" : null;
};

export const orderedVariables = (page: CreatorPage): CreatorVariable[] => {
  const result: CreatorVariable[] = [];
  const done = new Set<string>();

  const visit = (variable: CreatorVariable, path: ReadonlySet<string>) => {
    if (done.has(variable.id) || path.has(variable.id)) return;

    const source = isDerived(variable) ? findVariable(page, variable.source.from) : undefined;
    if (source) visit(source, new Set([...path, variable.id]));

    done.add(variable.id);
    result.push(variable);
  };

  page.variables.forEach((variable) => visit(variable, new Set()));
  return result;
};

export const derivesImage = (page: CreatorPage, variable: CreatorVariable): boolean => {
  const root = rootVariable(page, variable);
  return root ? isImageSource(root.source) : false;
};

export const derivesLink = (page: CreatorPage, variable: CreatorVariable): boolean => {
  const root = rootVariable(page, variable);
  return root ? isLinkSource(root.source) : false;
};

export const resolveVariableValues = (page: CreatorPage, read: (variable: CreatorVariable) => string | undefined): Record<string, string | undefined> => {
  const byId: Record<string, string | undefined> = {};

  for (const variable of orderedVariables(page)) {
    if (!isDerived(variable)) {
      byId[variable.id] = read(variable);
      continue;
    }

    const chain = followChain(page, variable);
    const applied = chain.root ? applyTextSteps(byId[variable.source.from], variable.source.steps) : undefined;
    byId[variable.id] = chain.root && isImageSource(chain.root.source) && !applied?.startsWith("https://") ? undefined : applied;
  }

  return Object.fromEntries(page.variables.map((variable) => [variable.name, byId[variable.id]]));
};