import type { WeaverseComponentProps } from "@weaverse/hydrogen/react-router";
import { createSchema } from "@weaverse/hydrogen/react-router";
import clsx from "clsx";
import React, { type CSSProperties } from "react";

interface ContentProps extends WeaverseComponentProps {
  itemPerRow: number;
  gap: number;
}

let itemsPerRowClasses: { [item: number]: string } = {
  1: "md:grid-cols-1",
  2: "md:grid-cols-2",
  3: "md:grid-cols-3",
  4: "md:grid-cols-4",
};

const HighlightContent = ({
  ref,
  ...props
}: ContentProps & { ref?: React.RefObject<HTMLDivElement | null> }) => {
  let { itemPerRow, gap, children, ...rest } = props;
  let style: CSSProperties = {
    "--item-gap": `${gap}px`,
  } as CSSProperties;
  let actualItemPerRow = Math.min(itemPerRow, React.Children.count(children));
  return (
    <div
      ref={ref}
      {...rest}
      className={clsx(
        "grid grid-cols-1 gap-x-(--item-gap) gap-y-6",
        itemsPerRowClasses[actualItemPerRow],
      )}
      style={style}
    >
      {children}
    </div>
  );
};

export default HighlightContent;

export const schema = createSchema({
  type: "highlight-content--item",
  title: "List items",
  settings: [
    {
      group: "Highlights",
      inputs: [
        {
          type: "range",
          name: "itemPerRow",
          label: "Items per row",
          defaultValue: 3,
          configs: {
            min: 1,
            max: 4,
            step: 1,
          },
        },
        {
          type: "range",
          label: "Gap",
          name: "gap",
          configs: {
            min: 16,
            max: 40,
            step: 6,
          },
          defaultValue: 24,
        },
      ],
    },
  ],
  childTypes: ["highlight--item"],
  presets: {
    children: [
      {
        type: "highlight--item",
      },
      {
        type: "highlight--item",
      },
      {
        type: "highlight--item",
      },
    ],
  },
});
