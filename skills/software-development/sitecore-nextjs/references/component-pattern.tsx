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

// Step 1: Extend ComponentProps + declare your fields
type MyComponentProps = ComponentProps & {
  fields: {
    heading: Field<string>;
    description: Field<string>;
    image: ImageField;
  };
};

// Step 2: Destructure fields, use optional chaining
const MyComponent = ({ fields }: MyComponentProps): JSX.Element => {
  return (
    <div className="your-tailwind-classes">
      <Image
        field={fields?.image}
        className="w-full h-auto object-cover"
        width={600}
        height={400}
      />
      <h2 className="text-3xl font-bold">
        <Text field={fields?.heading} />
      </h2>
      <div className="text-lg leading-relaxed">
        <RichText field={fields?.description} />
      </div>
    </div>
  );
};

// Step 3: Wrap with withDatasourceCheck
export default withDatasourceCheck()<MyComponentProps>(MyComponent);
