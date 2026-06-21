'use client';

import React, { JSX } from 'react';
import {
  Field,
  Text,
  RichText,
  withDatasourceCheck,
} from '@sitecore-content-sdk/nextjs';
import { ComponentProps } from 'lib/component-props';

type ___NAME___Props = ComponentProps & {
  fields: {
    title: Field<string>;
    description: Field<string>;
  };
};

const ___NAME___ = ({ fields }: ___NAME___Props): JSX.Element => {
  return (
    <div className="w-full max-w-3xl mx-auto px-4 py-8">
      <h2 className="text-3xl font-bold text-slate-800 mb-4">
        <Text field={fields?.title} />
      </h2>
      <div className="text-lg text-slate-600 leading-relaxed">
        <RichText field={fields?.description} />
      </div>
    </div>
  );
};

export default withDatasourceCheck()<___NAME___Props>(___NAME___);
