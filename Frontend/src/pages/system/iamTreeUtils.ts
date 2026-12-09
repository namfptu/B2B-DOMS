import type { DataNode } from 'antd/es/tree';
import type { RightNode } from '@/types/iam.types';

export const toAntdTreeData = (node?: RightNode | null): DataNode[] => {
  if (!node) return [];
  const mapNode = (item: RightNode): DataNode => ({
    key: item.id,
    title: `${item.name} (${item.id})`,
    children: item.children?.map(mapNode) ?? [],
  });
  return [mapNode(node)];
};

export const extractCheckedLeafKeys = (node?: RightNode | null): string[] => {
  if (!node) return [];
  const keys: string[] = [];
  const walk = (item: RightNode) => {
    const hasChildren = Boolean(item.children && item.children.length > 0);
    if (!hasChildren && item.isChecked && item.id !== 'R') {
      keys.push(item.id);
    }
    item.children?.forEach(walk);
  };
  walk(node);
  return keys;
};

export const collectAllKeys = (node?: RightNode | null): string[] => {
  if (!node) return [];
  const keys: string[] = [];
  const walk = (item: RightNode) => {
    keys.push(item.id);
    item.children?.forEach(walk);
  };
  walk(node);
  return keys;
};

export const findRightNode = (
  node: RightNode | null | undefined,
  id: string,
): RightNode | null => {
  if (!node) return null;
  if (node.id === id) return node;
  for (const child of node.children ?? []) {
    const found = findRightNode(child, id);
    if (found) return found;
  }
  return null;
};

const cloneNode = (node: RightNode): RightNode => ({
  ...node,
  children: node.children ? node.children.map(cloneNode) : [],
});

export const moveRightNode = (
  root: RightNode,
  dragKey: string,
  dropKey: string,
  dropPosition: number,
  dropToGap: boolean,
): RightNode => {
  if (dragKey === 'R' || dragKey === dropKey) return root;

  const cloned = cloneNode(root);
  let dragObj: RightNode | null = null;

  const removeFromTree = (current: RightNode): boolean => {
    if (!current.children) return false;
    const idx = current.children.findIndex((c) => c.id === dragKey);
    if (idx !== -1) {
      [dragObj] = current.children.splice(idx, 1);
      return true;
    }
    return current.children.some(removeFromTree);
  };

  removeFromTree(cloned);
  if (!dragObj) return root;

  const insertIntoTree = (current: RightNode): boolean => {
    if (!dropToGap && current.id === dropKey) {
      current.children = current.children ?? [];
      dragObj!.pId = current.id;
      current.children.unshift(dragObj!);
      return true;
    }

    if (!current.children) return false;
    const idx = current.children.findIndex((c) => c.id === dropKey);
    if (idx !== -1) {
      if (!dropToGap) {
        const target = current.children[idx];
        target.children = target.children ?? [];
        dragObj!.pId = target.id;
        target.children.unshift(dragObj!);
      } else {
        dragObj!.pId = current.id;
        const insertIndex = dropPosition < 0 ? idx : idx + 1;
        current.children.splice(insertIndex, 0, dragObj!);
      }
      return true;
    }

    return current.children.some(insertIntoTree);
  };

  insertIntoTree(cloned);

  const reindex = (current: RightNode) => {
    current.children?.forEach((child, index) => {
      child.orderNumber = index + 1;
      reindex(child);
    });
  };
  reindex(cloned);

  return cloned;
};
