import {
  createElement,
  Fragment,
  type HTMLAttributes,
  type ReactNode,
} from "react";

type RichTextNode = {
  type?: string;
  value?: string;
  url?: string;
  title?: string;
  target?: string;
  level?: number;
  listType?: "ordered" | "unordered";
  bold?: boolean;
  italic?: boolean;
  children?: RichTextNode[];
};

export interface RichTextProps extends HTMLAttributes<HTMLDivElement> {
  data: string | RichTextNode;
}

function renderChildren(node: RichTextNode, key: string): ReactNode {
  return node.children?.map((child, index) =>
    renderNode(child, `${key}-${index}`),
  );
}

function renderNode(node: RichTextNode, key: string): ReactNode {
  const children = renderChildren(node, key);
  switch (node.type) {
    case "root":
      return <Fragment key={key}>{children}</Fragment>;
    case "paragraph":
      return <p key={key}>{children}</p>;
    case "heading": {
      const level = Math.min(6, Math.max(1, node.level ?? 2));
      return createElement(`h${level}`, { key }, children);
    }
    case "list": {
      const List = node.listType === "ordered" ? "ol" : "ul";
      return <List key={key}>{children}</List>;
    }
    case "list-item":
      return <li key={key}>{children}</li>;
    case "link":
      return (
        <a
          key={key}
          href={node.url}
          target={node.target}
          title={node.title}
          rel={node.target === "_blank" ? "noreferrer" : undefined}
        >
          {children}
        </a>
      );
    case "text": {
      let value: ReactNode = node.value ?? "";
      if (node.bold) {
        value = <strong>{value}</strong>;
      }
      if (node.italic) {
        value = <em>{value}</em>;
      }
      return <Fragment key={key}>{value}</Fragment>;
    }
    default:
      return <Fragment key={key}>{children ?? node.value}</Fragment>;
  }
}

export function RichText({ data, ...props }: RichTextProps) {
  let document: RichTextNode;
  try {
    document = typeof data === "string" ? JSON.parse(data) : data;
  } catch {
    return <div {...props}>{String(data)}</div>;
  }
  return <div {...props}>{renderNode(document, "root")}</div>;
}
