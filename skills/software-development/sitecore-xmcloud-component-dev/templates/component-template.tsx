'use client';

import React, { JSX } from 'react';
import {
  Field,
  ImageField,
  LinkField,
  Text,
  RichText,
  Image,
  Link,
  withDatasourceCheck,
} from '@sitecore-content-sdk/nextjs';
import { ComponentProps } from 'lib/component-props';

type MyComponentProps = ComponentProps & {
  fields: {
    title: Field<string>;
    description: Field<string>;
    image: ImageField;
    ctaLink: LinkField;
  };
};

const MyComponent = ({ fields }: MyComponentProps): JSX.Element => {
  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-8">
      <h2 className="text-3xl font-bold text-slate-800 mb-4">
        <Text field={fields?.title} />
      </h2>
      <div className="text-lg text-slate-600 leading-relaxed mb-4">
        <RichText field={fields?.description} />
      </div>
      <div className="rounded-lg overflow-hidden mb-4">
        <Image field={fields?.image} className="w-full h-auto object-cover" width={600} height={400} />
      </div>
      <Link field={fields?.ctaLink} className="text-blue-600 hover:underline font-medium" />
    </div>
  );
};

export default withDatasourceCheck()<MyComponentProps>(MyComponent);
