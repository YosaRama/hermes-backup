'use client';

import React, { JSX } from 'react';
import {
  Field,
  Text,
  RichText,
  Image,
  ImageField,
  withDatasourceCheck,
} from '@sitecore-content-sdk/nextjs';
import { ComponentProps } from 'lib/component-props';

type COMPONENT_NAMEProps = ComponentProps & {
  fields: {
    title: Field<string>;
    description: Field<string>;
    image: ImageField;
  };
};

const COMPONENT_NAME = ({ fields }: COMPONENT_NAMEProps): JSX.Element => {
  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-8">
      <Text field={fields?.title} />
      <RichText field={fields?.description} />
      <Image field={fields?.image} className="w-full h-auto object-cover" width={600} height={400} />
    </div>
  );
};

export default withDatasourceCheck()<COMPONENT_NAMEProps>(COMPONENT_NAME);
