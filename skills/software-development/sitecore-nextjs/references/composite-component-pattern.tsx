// ================================================================
// Sitecore XM Cloud — Composite (Parent-Child) Component Pattern
// ================================================================
// TWO separate files required so codegen auto-discovers both.
// Named exports from a single file are NOT auto-registered.

// ── FILE 1: ChildItem.tsx (child, standalone file) ──────────────────
//
// 'use client';
// import React, { JSX } from 'react';
// import { Field, Text, RichText, withDatasourceCheck } from '@sitecore-content-sdk/nextjs';
// import { ComponentProps } from 'lib/component-props';
//
// type ChildItemProps = ComponentProps & {
//   fields: {
//     title: Field<string>;
//     description: Field<string>;
//   };
// };
//
// const ChildItem = ({ fields }: ChildItemProps): JSX.Element => {
//   return (
//     <div>
//       <Text field={fields?.title} />
//       <RichText field={fields?.description} />
//     </div>
//   );
// };
//
// export default withDatasourceCheck()<ChildItemProps>(ChildItem);

// ── FILE 2: Parent.tsx (container, imports child, re-exports) ─────
//
// 'use client';
// import React, { JSX } from 'react';
// import { Field, Text, Placeholder, withDatasourceCheck } from '@sitecore-content-sdk/nextjs';
// import { ComponentProps } from 'lib/component-props';
// import ChildItem from './ChildItem';
//
// type ParentProps = ComponentProps & {
//   fields: { title: Field<string> };
// };
//
// const Parent = ({ fields, rendering }: ParentProps): JSX.Element => {
//   return (
//     <div>
//       <Text field={fields?.title} />
//       <Placeholder name="parent-items" rendering={rendering} />
//     </div>
//   );
// };
//
// export default withDatasourceCheck()<ParentProps>(Parent);
// export { ChildItem };
