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

type {{ComponentName}}Props = ComponentProps & {
  fields: {
    title: Field<string>;
    description: Field<string>;
    image: ImageField;
  };
};

const {{ComponentName}} = ({ fields }: {{ComponentName}}Props): JSX.Element => {
  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-8">
      <h2 className="text-3xl font-bold text-slate-800 mb-4">
        <Text field={fields?.title} />
      </h2>
      <div className="text-lg text-slate-600 leading-relaxed mb-6">
        <RichText field={fields?.description} />
      </div>
      <Image
        field={fields?.image}
        className="w-full h-auto object-cover rounded-lg"
        width={800}
        height={400}
      />
    </div>
  );
};

export default withDatasourceCheck()<{{ComponentName}}Props>({{ComponentName}});
