import { expect, test } from 'vitest';
import { architectureProblems } from '#source/checks/architecture-rules';
import { writeTree } from '#tests/temporary-files';

test('accepts imports that follow the dependency rule', () => {
  const root = writeTree({
    'source/adapters/repository.ts':
      'import { open } from "#source/application/open";\nimport { money } from "#source/domain/money";\nexport const value = [open, money];\n',
    'source/application/open.ts':
      'import { money } from "#source/domain/money";\nexport const open = money;\n',
    'source/checks/rule.ts':
      'import { readFileSync } from "node:fs";\nimport ts from "typescript";\nexport const rule = [readFileSync, ts];\n',
    'source/client/screen.tsx':
      'import { Dialog } from "@base-ui/react/dialog";\nimport { motion } from "motion/react";\nimport { useState } from "react";\nimport { createRoot } from "react-dom/client";\nimport { useParams } from "react-router";\nimport type { GroupsView } from "#source/contract/api";\nimport "#source/client/main.css";\nexport const screen = [Dialog, motion, useState, createRoot, useParams];\n',
    'source/domain/money.ts': 'export const money = 1;\n',
    'source/infrastructure/setup.ts': 'export const setup = 1;\n',
    'source/infrastructure/worker.ts':
      'export { value } from "#source/adapters/repository";\nimport "#source/infrastructure/setup";\n',
    'tests/money.test.ts': 'import { money } from "#source/domain/money";\n',
  });
  expect(architectureProblems(root)).toStrictEqual([]);
});

test('rejects an inner layer that imports an outer layer', () => {
  const root = writeTree({
    'source/application/open.ts':
      'import { route } from "#source/adapters/route";\nexport const open = route;\n',
    'source/domain/money.ts':
      'import { open } from "#source/application/open";\nexport const money = open;\n',
  });
  expect(architectureProblems(root)).toStrictEqual([
    'source/application/open.ts imports #source/adapters/route, but the application layer may only depend on application or domain',
    'source/domain/money.ts imports #source/application/open, but the domain layer may only depend on domain',
  ]);
});

test('rejects packages, built-ins, unknown layers, and other roots outside the checks layer', () => {
  const root = writeTree({
    'source/adapters/clock.ts':
      'import { setTimeout } from "node:timers";\nexport const wait = setTimeout;\n',
    'source/client/ruler.ts':
      'import { open } from "#source/application/open";\nexport const ruler = open;\n',
    'source/client/screen.tsx': 'import { chunk } from "lodash";\nexport const screen = chunk;\n',
    'source/domain/money.ts':
      'import { helper } from "#tests/helper";\nexport const money = helper;\n',
    'source/helpers.ts': 'export const helper = 1;\n',
    'source/infrastructure/worker.ts': 'import library from "library";\nexport default library;\n',
    'source/views/page.ts': 'export const page = 1;\n',
  });
  expect(architectureProblems(root)).toStrictEqual([
    'source/adapters/clock.ts imports node:timers, but only the checks layer may use Node built-ins',
    'source/client/ruler.ts imports #source/application/open, but the client layer may only depend on client, contract, or domain',
    'source/client/screen.tsx imports lodash, but the client layer may only use @base-ui/react/accordion, @base-ui/react/alert-dialog, @base-ui/react/autocomplete, @base-ui/react/checkbox, @base-ui/react/collapsible, @base-ui/react/dialog, @base-ui/react/drawer, @base-ui/react/field, @base-ui/react/input, @base-ui/react/menu, @base-ui/react/popover, @base-ui/react/select, @base-ui/react/slider, @base-ui/react/toast, @base-ui/react/tooltip, @rafaelss95/toolkit/counted-text, @rafaelss95/toolkit/parsed-date, @rafaelss95/toolkit/parsed-number, motion/react, react, react-dom/client, or react-router',
    'source/domain/money.ts imports #tests/helper, but the domain layer may only use @rafaelss95/toolkit/parsed-date, @rafaelss95/toolkit/parsed-number, or valibot',
    'source/helpers.ts must live in one of the adapters, application, checks, client, contract, domain, or infrastructure layers',
    'source/infrastructure/worker.ts imports library, but the infrastructure layer may only use @rafaelss95/toolkit/parsed-date or @rafaelss95/toolkit/parsed-number',
    'source/views/page.ts must live in one of the adapters, application, checks, client, contract, domain, or infrastructure layers',
  ]);
});
