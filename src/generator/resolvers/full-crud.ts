import type {
  OptionalKind,
  MethodDeclarationStructure,
  Project,
  SourceFile,
} from "ts-morph";
import path from "node:path";

import { resolversFolderName, crudResolversFolderName } from "../config";
import {
  ImportCollector,
  generateArgsImports,
  generateModelsImports,
  generateOutputsImports,
  generateHelpersFileImport,
} from "../imports";
import { generateCrudResolverClassMethodDeclaration } from "./helpers";
import type { DmmfDocument } from "../dmmf/dmmf-document";
import type { DMMF } from "../dmmf/types";
import type { GeneratorOptions } from "../options";

export default function generateCrudResolverClassFromMapping(
  project: Project,
  baseDirPath: string,
  mapping: DMMF.ModelMapping,
  model: DMMF.Model,
  dmmfDocument: DmmfDocument,
  generatorOptions: GeneratorOptions,
): SourceFile {
  const filePath = path.resolve(
    path.resolve(
      baseDirPath,
      resolversFolderName,
      crudResolversFolderName,
      model.typeName,
    ),
    `${mapping.resolverName}.ts`,
  );
  const sourceFile = project.createSourceFile(filePath, undefined, {
    overwrite: true,
  });

  const imports = new ImportCollector();
  imports.add("type-graphql", "Resolver", "Ctx", "Info");
  for (const action of mapping.actions)
    imports.add("type-graphql", action.operation);
  if (mapping.actions.some(a => a.argsTypeName !== undefined)) {
    imports.add("type-graphql", "Args");
  }
  imports.addTypeOnly("graphql", "GraphQLResolveInfo");
  imports.flush(sourceFile);
  generateArgsImports(
    sourceFile,
    mapping.actions
      .filter(it => it.argsTypeName !== undefined)
      .map(it => it.argsTypeName!),
    0,
  );
  generateHelpersFileImport(sourceFile, 3);

  const distinctOutputTypesNames = Array.from(
    new Set(mapping.actions.map(it => it.outputTypeName)),
  );
  const modelOutputTypeNames = distinctOutputTypesNames.filter(typeName =>
    dmmfDocument.isModelTypeName(typeName),
  );
  const otherOutputTypeNames = distinctOutputTypesNames.filter(
    typeName => !dmmfDocument.isModelTypeName(typeName),
  );
  generateModelsImports(sourceFile, modelOutputTypeNames, 3);
  generateOutputsImports(sourceFile, otherOutputTypeNames, 2);

  sourceFile.addClass({
    name: mapping.resolverName,
    isExported: true,
    decorators: [
      {
        name: "Resolver",
        arguments: [`_of => ${model.typeName}`],
      },
    ],
    methods: mapping.actions.map<OptionalKind<MethodDeclarationStructure>>(
      action =>
        generateCrudResolverClassMethodDeclaration(
          action,
          mapping,
          dmmfDocument,
          generatorOptions,
        ),
    ),
  });

  return sourceFile;
}
