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

type ExampleComponentProps = ComponentProps & {
  fields: {
    heading: Field<string>;
    body: Field<string>;
    image: ImageField;
    link: LinkField;
  };
};

const ExampleComponent = ({ fields }: ExampleComponentProps): JSX.Element => {
  return (
    <div className="component">
      <Text tag="h2" field={fields?.heading} />
      <RichText field={fields?.body} />
      <Image field={fields?.image} width={600} height={400} />
      <Link field={fields?.link} />
    </div>
  );
};

export default withDatasourceCheck()<ExampleComponentProps>(ExampleComponent);
