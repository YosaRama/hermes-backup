'use client';

import React, { JSX } from 'react';
import {
  Field,
  ImageField,
  Text,
  RichText,
  Image,
  withDatasourceCheck,
} from '@sitecore-content-sdk/nextjs';
import { ComponentProps } from 'lib/component-props';
// NOTE: some starters use '@/lib/component-props' — check tsconfig paths. basic-nextjs uses 'lib/component-props'.

type MyComponentProps = ComponentProps & {
  fields: {
    heading: Field<string>;
    description: Field<string>;
    image: ImageField;
  };
};

const MyComponent = ({ fields }: MyComponentProps): JSX.Element => {
  return (
    <div className="p-8 max-w-6xl mx-auto">
      <h2>
        <Text field={fields?.heading} />
      </h2>
      <div>
        <RichText field={fields?.description} />
      </div>
      <Image
        field={fields?.image}
        width={600}
        height={400}
      />
    </div>
  );
};

export default withDatasourceCheck()<MyComponentProps>(MyComponent);
