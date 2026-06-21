#!/usr/bin/env node

/**
 * Sitecore Component Generator — Interactive + CLI modes
 *
 * CLI mode (non-interactive):
 *   yarn generate:component Hero --fields title,description,backgroundImage
 *   yarn generate:component Accordion --fields title --items title,description,image
 *
 * Interactive mode (no flags):
 *   yarn generate:component
 *
 * Field type auto-detection (by name pattern):
 *   image/icon/logo/photo/avatar/banner → Image
 *   link/cta/url/button                → General Link
 *   description/body/content/rich       → Rich Text
 *   everything else                     → Single-Line Text
 */

import { randomUUID } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as readline from 'node:readline';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const SRC = resolve(ROOT, 'themes/senoko-energy/src/components');
const AUTHORING = resolve(ROOT, 'authoring/items/basic-nextjs');

// ── Interactive prompts (built-in readline, zero deps) ─────────────────────

function ask(rl, question) {
  return new Promise(resolve => rl.question(question, resolve));
}

function createRL() {
  return readline.createInterface({ input: process.stdin, output: process.stdout });
}

const VALID_FIELD_SUGGESTIONS = [
  'title', 'heading', 'subheading', 'description', 'body', 'content',
  'image', 'backgroundImage', 'icon', 'logo', 'avatar', 'thumbnail',
  'link', 'ctaLink', 'buttonLink', 'url',
  'author', 'date', 'tag', 'category', 'price',
];

async function interactiveMode() {
  const rl = createRL();

  console.log('\n🛠  Sitecore Component Generator\n');
  console.log('   Press Ctrl+C to cancel at any time.\n');

  // Step 1: Component name
  let name;
  while (true) {
    name = (await ask(rl, '📛 Component name (PascalCase): ')).trim();
    if (!name) {
      console.log('   ⚠️  Name is required.\n');
      continue;
    }
    if (!/^[A-Z][a-zA-Z0-9]*$/.test(name)) {
      console.log('   ⚠️  Must start with uppercase letter, letters/numbers only.\n');
      continue;
    }
    break;
  }

  // Step 2: Field suggestions
  console.log(`\n   Common fields: ${VALID_FIELD_SUGGESTIONS.join(', ')}`);
  console.log('   Type detection: image*→Image  link*→Link  description*/body*→RichText  other→Text\n');

  // Step 3: Parent fields (one by one)
  console.log('📝 Add fields for the component (type "done" when finished):\n');
  const fields = [];
  for (let i = 1; ; i++) {
    const f = (await ask(rl, `   Field ${i} name: `)).trim().toLowerCase();
    if (f === 'done' || f === '') {
      if (fields.length === 0) {
        console.log('   ⚠️  At least one field is required. Adding default "title".\n');
        fields.push('title');
      }
      break;
    }
    if (fields.includes(f)) {
      console.log('   ⚠️  Field already added.\n');
      i--;
      continue;
    }
    fields.push(f);
    const t = detectType(f);
    console.log(`        → ${t}`);
  }

  // Step 4: Composite?
  const isComposite = (await ask(rl, '\n📦 Is this a composite (has child items like an Accordion)? [y/N]: ')).trim().toLowerCase();
  let items = [];
  let itemName = null;

  if (isComposite === 'y' || isComposite === 'yes') {
    itemName = name + 'Item';
    console.log(`\n📝 Add fields for "${itemName}" child item (type "done" when finished):\n`);
    for (let i = 1; ; i++) {
      const f = (await ask(rl, `   Field ${i} name: `)).trim().toLowerCase();
      if (f === 'done' || f === '') {
        if (items.length === 0) {
          console.log('   ⚠️  At least one field required. Adding default "title".\n');
          items.push('title');
        }
        break;
      }
      if (items.includes(f)) {
        console.log('   ⚠️  Field already added.\n');
        i--;
        continue;
      }
      items.push(f);
      const t = detectType(f);
      console.log(`        → ${t}`);
    }
  }

  rl.close();

  // ── Summary ──
  console.log('\n══════════════════════════════════════════');
  console.log(`  Component:  ${name}`);
  console.log(`  Fields:     ${fields.join(', ')}`);
  if (isComposite) console.log(`  Child:      ${itemName} (${items.join(', ')})`);
  console.log('══════════════════════════════════════════\n');

  return { name, fields, composite: isComposite, items, itemName };
}

// ── Template IDs ───────────────────────────────────────────────────────────

const TPL = {
  FOLDER:      '0437fee2-44c9-46a6-abe9-28858d9fee8c',
  TEMPLATE:    'ab86861a-6030-46c5-b394-e8f99e8b87db',
  SECTION:     'e269fbb5-3750-427a-9149-7aa950b49301',
  FIELD:       '455a3e98-a627-4b40-8035-e683a0331ac7',
  RENDERING:   '04646a89-996f-4ee7-878a-ffdbf1f0ef0d',
};

const FLD = {
  TYPE:             'ab162cc0-dc80-4abf-8871-998ee5d7ba32',
  SORTORDER:        'ba3f86a2-4a1c-4d78-b63d-91c2779c1b5e',
  COMPONENT_NAME:   '037fe404-dd19-4bf7-8e30-4dadf68b27b0',
  DATASOURCE_TPL:   '1a7c85e5-dc0b-490d-9187-bb1dbcb4c72f',
  DATASOURCE_LOC:   'b5b27af1-25ef-405c-87ce-369b3a004016',
  ALLOWED_CONTROLS: 'e391b526-d0c5-439d-803e-17512eae6222',
  CREATED:          '25bed78c-4957-4165-998a-ca1b52f67497',
};

const PARENTS = {
  TEMPLATES:    '83170A1C-3E8A-41D7-A070-9C1A451BE4DF',
  RENDERINGS:   '73109F0F-CCD6-4162-A542-997B60B611DA',
  PLACEHOLDERS: '95F659A7-FAE1-4B5F-BC14-C0C2E5E1F903',
};

const SITE = 'senoko-energy-site';
const TPL_BASE = `/sitecore/templates/Project/${SITE}/BasicNextjs`;
const REN_BASE = `/sitecore/layout/Renderings/Project/${SITE}/BasicNextjs`;

// ── Helpers ────────────────────────────────────────────────────────────────

const uid = () => randomUUID().toUpperCase();

const langEn = () => `Languages:
- Language: en
  Versions:
  - Version: 1
    Fields:
    - ID: "${FLD.CREATED}"
      Hint: __Created
      Value: 20250610T000000Z`;

function detectType(name) {
  const n = name.toLowerCase();
  if (/image|icon|logo|thumbnail|photo|picture|avatar|banner/.test(n)) return 'Image';
  if (/link|cta|url|button/.test(n)) return 'General Link';
  if (/description|body|content|text|rich|summary|copy|bio/.test(n)) return 'Rich Text';
  return 'Single-Line Text';
}

function tsType(t) { return t === 'Image' ? 'ImageField' : t === 'General Link' ? 'LinkField' : 'Field<string>'; }
function sdkComp(t) { return t === 'Image' ? 'Image' : t === 'General Link' ? 'Link' : t === 'Rich Text' ? 'RichText' : 'Text'; }

// ── TSX generators ─────────────────────────────────────────────────────────

function generateSimpleTSX(name, fields) {
  const props = [], jsx = [];
  const sdkTypes = new Set();

  for (const f of fields) {
    const t = detectType(f);
    props.push(`    ${f}: ${tsType(t)};`);
    const c = sdkComp(t);
    sdkTypes.add(c);
    if (tsType(t) === 'ImageField') sdkTypes.add('ImageField');
    if (tsType(t) === 'LinkField') sdkTypes.add('LinkField');
    if (tsType(t) === 'Field<string>') sdkTypes.add('Field');
    if (c === 'Image') jsx.push(`        <Image field={fields?.${f}} className="w-full h-auto object-cover" width={600} height={400} />`);
    else if (c === 'Link') jsx.push(`        <Link field={fields?.${f}} className="text-blue-600 hover:underline" />`);
    else if (c === 'RichText') jsx.push(`        <RichText field={fields?.${f}} />`);
    else jsx.push(`        <Text field={fields?.${f}} />`);
  }

  return `'use client';

import React, { JSX } from 'react';
import {
  ${[...sdkTypes].join(',\n  ')},
} from '@sitecore-content-sdk/nextjs';
import { withDatasourceCheck } from '@sitecore-content-sdk/nextjs';
import { ComponentProps } from 'lib/component-props';

type ${name}Props = ComponentProps & {
  fields: {
${props.join('\n')}
  };
};

const ${name} = ({ fields }: ${name}Props): JSX.Element => {
  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-8">
${jsx.join('\n')}
    </div>
  );
};

export default withDatasourceCheck()<${name}Props>(${name});
`;
}

function generateCompositeTSX(name, parentFields, itemName, itemFields) {
  const pProps = [], pJsx = [];

  for (const f of parentFields) {
    const t = detectType(f);
    pProps.push(`    ${f}: ${tsType(t)};`);
    const c = sdkComp(t);
    if (c === 'Image') pJsx.push(`        <Image field={fields?.${f}} className="w-full h-auto object-cover" width={600} height={400} />`);
    else if (c === 'Link') pJsx.push(`        <Link field={fields?.${f}} className="text-blue-600 hover:underline" />`);
    else if (c === 'RichText') pJsx.push(`        <RichText field={fields?.${f}} />`);
    else pJsx.push(`        <Text field={fields?.${f}} />`);
  }
  pProps.push('    items: Field<string>;');

  const iProps = [], iJsx = [];
  for (const f of itemFields) {
    const t = detectType(f);
    iProps.push(`    ${f}: ${tsType(t)};`);
    const c = sdkComp(t);
    if (c === 'Image') iJsx.push(`            <Image field={itemFields?.${f}} className="w-full h-48 object-cover rounded-lg" width={400} height={200} />`);
    else if (c === 'Link') iJsx.push(`            <Link field={itemFields?.${f}} className="text-blue-600 hover:underline" />`);
    else if (c === 'RichText') iJsx.push(`            <RichText field={itemFields?.${f}} />`);
    else iJsx.push(`            <Text field={itemFields?.${f}} />`);
  }

  return `'use client';

import React, { JSX, useState } from 'react';
import {
  Field,
  Text,
  RichText,
  Image,
  ImageField,
  withDatasourceCheck,
} from '@sitecore-content-sdk/nextjs';
import { ComponentProps } from 'lib/component-props';

// ── ${itemName} (child item) ──────────────────────────────────────────────

type ${itemName}Props = ComponentProps & {
  fields: {
${iProps.join('\n')}
  };
};

const ${itemName} = ({ fields: itemFields }: ${itemName}Props): JSX.Element => {
  const [open, setOpen] = useState(false);

  return (
    <div className="border border-slate-200 rounded-lg overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between p-4 bg-slate-50 hover:bg-slate-100 transition-colors"
      >
        <span className="font-semibold text-slate-800">
          <Text field={itemFields?.title} />
        </span>
        <span className="text-slate-400 text-xl">{open ? '\u2212' : '+'}</span>
      </button>
      {open && (
        <div className="p-4 space-y-3">
${iJsx.join('\n')}
        </div>
      )}
    </div>
  );
};

// ── ${name} (parent container) ────────────────────────────────────────────

type ${name}Props = ComponentProps & {
  fields: {
${pProps.join('\n')}
  };
};

const ${name} = ({ fields }: ${name}Props): JSX.Element => {
  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-8">
${pJsx.join('\n')}
      <div className="space-y-3 mt-6">
        <div className="text-slate-500 italic text-sm">
          Add ${itemName} items via the placeholder in Pages editor
        </div>
      </div>
    </div>
  );
};

export default withDatasourceCheck()<${name}Props>(${name});
export { ${itemName} };
`;
}

// ── YAML generators ────────────────────────────────────────────────────────

function yaml(id, parent, template, path, sharedFields = '') {
  return `---
ID: "${id}"
Parent: "${parent}"
Template: "${template}"
Path: "${path}"${sharedFields ? '\nSharedFields:\n' + sharedFields : ''}
${langEn()}`;
}

function yamlTemplate(id, parent, path) { return yaml(id, parent, TPL.TEMPLATE, path); }
function yamlSection(id, parent, path, sort = 100) {
  return yaml(id, parent, TPL.SECTION, path,
    `- ID: "${FLD.SORTORDER}"\n  Hint: __Sortorder\n  Value: ${sort}`);
}
function yamlField(id, parent, path, fieldType, sort = 100) {
  return yaml(id, parent, TPL.FIELD, path,
    `- ID: "${FLD.TYPE}"\n  Hint: Type\n  Value: "${fieldType}"\n- ID: "${FLD.SORTORDER}"\n  Hint: __Sortorder\n  Value: ${sort}`);
}
function yamlRendering(id, parent, path, compName, dsPath) {
  return yaml(id, parent, TPL.RENDERING, path,
    `- ID: "${FLD.COMPONENT_NAME}"\n  Hint: componentName\n  Value: ${compName}\n- ID: "${FLD.DATASOURCE_TPL}"\n  Hint: Datasource Template\n  Value: "${dsPath}"\n- ID: "${FLD.DATASOURCE_LOC}"\n  Hint: Datasource Location\n  Value: "./Components"`);
}

// ── File writers ───────────────────────────────────────────────────────────

function writeTemplateYAMLs(name, fields, ids, parentId) {
  const dir = resolve(AUTHORING, 'templates/senoko-energy-site/BasicNextjs', name);
  mkdirSync(resolve(dir, 'Data'), { recursive: true });
  writeFileSync(resolve(dir, `${name}.yml`), yamlTemplate(ids.template, parentId, `${TPL_BASE}/${name}`));
  writeFileSync(resolve(dir, 'Data.yml'), yamlSection(ids.section, ids.template, `${TPL_BASE}/${name}/Data`));
  fields.forEach((f, i) => {
    const type = detectType(f);
    writeFileSync(resolve(dir, 'Data', `${f}.yml`),
      yamlField(ids[`field_${f}`], ids.section, `${TPL_BASE}/${name}/Data/${f}`, type, (i + 1) * 100));
  });
}

function writeRenderingYAML(name, ids, parentId) {
  const dir = resolve(AUTHORING, 'renderings/senoko-energy-site/BasicNextjs');
  mkdirSync(dir, { recursive: true });
  writeFileSync(resolve(dir, `${name}.yml`),
    yamlRendering(ids.rendering, parentId, `${REN_BASE}/${name}`, name, `${TPL_BASE}/${name}`));
}

function updateHeadlessMain(renderingId) {
  const psPath = resolve(AUTHORING, 'placeholderSettings/senoko-energy-site/BasicNextjs/headless-main.yml');
  if (!existsSync(psPath)) return;
  let ps = readFileSync(psPath, 'utf-8');
  ps = ps.replace(
    /(Hint: Allowed Controls\s*\n\s*Value:\s*")([^"]*)(")/,
    (_, pre, val, suf) => val.includes(renderingId) ? _ : `${pre}${val}|{${renderingId}}${suf}`
  );
  writeFileSync(psPath, ps);
}

// ── CLI mode parser ────────────────────────────────────────────────────────

function parseCLIArgs() {
  const args = process.argv.slice(2);
  const name = args[0];
  if (!name) return null;

  if (!/^[A-Z][a-zA-Z0-9]*$/.test(name)) {
    console.error('Component name must be PascalCase (e.g., Hero, MyWidget)');
    process.exit(1);
  }

  const getVal = (flag) => {
    const i = args.indexOf(flag);
    return i >= 0 ? (args[i + 1] || '').split(',').map(f => f.trim()).filter(Boolean) : [];
  };

  const fields = getVal('--fields');
  if (fields.length === 0) fields.push('title', 'description');
  const items = getVal('--items');
  const composite = items.length > 0;

  return { name, fields, composite, items, itemName: composite ? name + 'Item' : null };
}

// ── Main ───────────────────────────────────────────────────────────────────

function generate(config) {
  const { name, fields, composite, items, itemName } = config;

  console.log(`\n🔨 Generating ${composite ? 'composite' : 'simple'} component: ${name}`);
  if (fields.length > 0) console.log(`   Parent fields: ${fields.join(', ')}`);
  if (composite) console.log(`   Child (${itemName}) fields: ${items.join(', ')}`);

  const ids = { template: uid(), section: uid(), rendering: uid() };
  for (const f of fields) ids[`field_${f}`] = uid();

  let childIds = null;
  if (composite) {
    childIds = { template: uid(), section: uid(), rendering: uid() };
    for (const f of items) childIds[`field_${f}`] = uid();
  }

  const tsxContent = composite
    ? generateCompositeTSX(name, fields, itemName, items)
    : generateSimpleTSX(name, fields);
  writeFileSync(resolve(SRC, `${name}.tsx`), tsxContent);
  console.log(`✅ src/components/${name}.tsx`);

  writeTemplateYAMLs(name, fields, ids, PARENTS.TEMPLATES);
  console.log(`✅ authoring/.../templates/.../${name}/ (${2 + fields.length} files)`);

  if (composite) {
    writeTemplateYAMLs(itemName, items, childIds, PARENTS.TEMPLATES);
    console.log(`✅ authoring/.../templates/.../${itemName}/ (${2 + items.length} files)`);
  }

  writeRenderingYAML(name, ids, PARENTS.RENDERINGS);
  console.log(`✅ authoring/.../renderings/.../${name}.yml`);

  if (composite) {
    writeRenderingYAML(itemName, childIds, PARENTS.RENDERINGS);
    console.log(`✅ authoring/.../renderings/.../${itemName}.yml`);
  }

  updateHeadlessMain(ids.rendering);
  if (composite) updateHeadlessMain(childIds.rendering);
  console.log(`✅ Updated headless-main.yml`);

  console.log(`\n📋 IDs:`);
  console.log(`   ${name.padEnd(18)} template: ${ids.template}`);
  console.log(`   ${''.padEnd(18)} rendering: ${ids.rendering}`);
  if (composite) {
    console.log(`   ${itemName.padEnd(18)} template: ${childIds.template}`);
    console.log(`   ${''.padEnd(18)} rendering: ${childIds.rendering}`);
  }
  console.log(`\n📦 Deploy:  dotnet sitecore ser push`);
  console.log(`🧪 Test:    Open Pages editor → drag "${name}" onto a page\n`);
}

// ── Entry ──────────────────────────────────────────────────────────────────

const cli = parseCLIArgs();

if (cli) {
  generate(cli);
} else {
  const config = await interactiveMode();
  generate(config);
}
