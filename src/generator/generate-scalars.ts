import { SourceFile } from "ts-morph";
import { ImportCollector, generatePrismaNamespaceImport } from "./imports";

import { GeneratorOptions } from "./options";

export function generateCustomScalars(
  sourceFile: SourceFile,
  options: GeneratorOptions,
) {
  const imports = new ImportCollector();
  imports.add("graphql", "GraphQLScalarType");
  imports.flush(sourceFile);
  generatePrismaNamespaceImport(sourceFile, options);

  sourceFile.addStatements(/* ts */ `
    export const DecimalJSScalar = new GraphQLScalarType({
      name: "Decimal",
      description: "GraphQL Scalar representing the Prisma.Decimal type, based on Decimal.js library.",
      serialize: (value: unknown) => {
        if (!(Prisma.Decimal.isDecimal(value))) {
          throw new Error(\`[DecimalError] Invalid argument: \${Object.prototype.toString.call(value)}. Expected Prisma.Decimal.\`);
        }
        return (value as Prisma.Decimal).toString();
      },
      parseValue: (value: unknown) => {
        if (!(typeof value === "string")) {
          throw new Error(\`[DecimalError] Invalid argument: \${typeof value}. Expected string.\`);
        }
        return new Prisma.Decimal(value);
      },
    });
  `);
}
