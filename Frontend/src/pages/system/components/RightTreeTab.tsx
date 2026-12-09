import { useEffect, useState } from 'react';
import {
  DeleteOutlined,
  PlusOutlined,
  ReloadOutlined,
  SaveOutlined,
} from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Button,
  Card,
  Col,
  Empty,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Row,
  Space,
  Spin,
  Switch,
  Tree,
  Typography,
} from 'antd';
import type { TreeProps } from 'antd';
import { rightApi } from '@/api/iam.api';
import {
  collectAllKeys,
  findRightNode,
  moveRightNode,
  toAntdTreeData,
} from '@/pages/system/iamTreeUtils';
import type { RightCreateUpdatePayload, RightNode } from '@/types/iam.types';

export function RightTreeTab() {
  const queryClient = useQueryClient();
  const [treeDraft, setTreeDraft] = useState<RightNode | null>(null);
  const [orderDirty, setOrderDirty] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [editForm] = Form.useForm<RightCreateUpdatePayload>();
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm] = Form.useForm<RightCreateUpdatePayload>();

  const { data: rightTree, isLoading } = useQuery({
    queryKey: ['iam-right-tree'],
    queryFn: () => rightApi.getRightTree(),
  });

  useEffect(() => {
    if (rightTree) {
      setTreeDraft(rightTree);
      setOrderDirty(false);
    }
  }, [rightTree]);

  const selectedNode = selectedId
    ? findRightNode(treeDraft, selectedId)
    : null;

  useEffect(() => {
    if (selectedNode) {
      editForm.setFieldsValue({
        id: selectedNode.id,
        name: selectedNode.name,
        pId: selectedNode.pId ?? 'R',
        orderNumber: selectedNode.orderNumber ?? 0,
        isActive: selectedNode.isActive ?? true,
      });
    }
  }, [selectedNode, editForm]);

  const invalidateTree = () => {
    queryClient.invalidateQueries({ queryKey: ['iam-right-tree'] });
    queryClient.invalidateQueries({ queryKey: ['iam-account-detail'] });
    queryClient.invalidateQueries({ queryKey: ['iam-account-group-detail'] });
  };

  const insertMutation = useMutation({
    mutationFn: rightApi.insert,
    onSuccess: () => {
      setCreateOpen(false);
      createForm.resetFields();
      invalidateTree();
    },
  });

  const updateMutation = useMutation({
    mutationFn: rightApi.update,
    onSuccess: invalidateTree,
  });

  const updateOrderMutation = useMutation({
    mutationFn: rightApi.updateOrder,
    onSuccess: () => {
      setOrderDirty(false);
      invalidateTree();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: rightApi.delete,
    onSuccess: () => {
      setSelectedId(null);
      invalidateTree();
    },
  });

  const handleDrop: TreeProps['onDrop'] = (info) => {
    if (!treeDraft) return;
    const dragKey = String(info.dragNode.key);
    const dropKey = String(info.node.key);
    const dropPos = info.node.pos.split('-');
    const dropPosition =
      info.dropPosition - Number(dropPos[dropPos.length - 1]);

    const nextTree = moveRightNode(
      treeDraft,
      dragKey,
      dropKey,
      dropPosition,
      info.dropToGap,
    );
    setTreeDraft(nextTree);
    setOrderDirty(true);
  };

  const openCreateChild = () => {
    createForm.setFieldsValue({
      id: '',
      name: '',
      pId: selectedNode?.id ?? 'R',
      orderNumber: (selectedNode?.children?.length ?? 0) + 1,
      isActive: true,
    });
    setCreateOpen(true);
  };

  const treeData = toAntdTreeData(treeDraft);
  const expandedKeys = collectAllKeys(treeDraft);

  return (
    <Row gutter={16}>
      <Col xs={24} lg={13}>
        <Card
          title="Cây phân quyền hệ thống"
          extra={
            <Space>
              <Button
                icon={<ReloadOutlined />}
                onClick={() => invalidateTree()}
              >
                Tải lại
              </Button>
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={openCreateChild}
              >
                Thêm quyền
              </Button>
              {orderDirty && (
                <Button
                  type="primary"
                  ghost
                  icon={<SaveOutlined />}
                  loading={updateOrderMutation.isPending}
                  onClick={() => treeDraft && updateOrderMutation.mutate(treeDraft)}
                >
                  Lưu thứ tự
                </Button>
              )}
            </Space>
          }
        >
          <Typography.Paragraph type="secondary" style={{ fontSize: 12 }}>
            Chọn một nút để xem/chỉnh sửa. Kéo thả nút để thay đổi thứ tự hoặc
            nhóm cha, sau đó bấm <strong>Lưu thứ tự</strong>.
          </Typography.Paragraph>

          {isLoading ? (
            <div style={{ textAlign: 'center', padding: 32 }}>
              <Spin />
            </div>
          ) : treeData.length > 0 ? (
            <Tree
              showLine
              draggable
              blockNode
              defaultExpandedKeys={expandedKeys}
              selectedKeys={selectedId ? [selectedId] : []}
              onSelect={(keys) =>
                setSelectedId(keys.length > 0 ? String(keys[0]) : null)
              }
              onDrop={handleDrop}
              treeData={treeData}
            />
          ) : (
            <Empty description="Chưa có dữ liệu cây quyền" />
          )}
        </Card>
      </Col>

      <Col xs={24} lg={11}>
        <Card title="Chi tiết nút quyền">
          {!selectedNode ? (
            <Empty description="Chọn một nút trên cây quyền để chỉnh sửa" />
          ) : (
            <Form
              form={editForm}
              layout="vertical"
              onFinish={(values) => updateMutation.mutate(values)}
            >
              <Form.Item name="id" label="Mã quyền (Id)">
                <Input disabled />
              </Form.Item>
              <Form.Item
                name="name"
                label="Tên quyền"
                rules={[{ required: true, message: 'Vui lòng nhập tên quyền' }]}
              >
                <Input disabled={selectedNode.id === 'R'} />
              </Form.Item>
              <Form.Item name="pId" label="Mã quyền cha (PId)">
                <Input disabled={selectedNode.id === 'R'} />
              </Form.Item>
              <Form.Item name="orderNumber" label="Thứ tự hiển thị">
                <InputNumber
                  min={0}
                  style={{ width: '100%' }}
                  disabled={selectedNode.id === 'R'}
                />
              </Form.Item>
              <Form.Item
                name="isActive"
                label="Kích hoạt"
                valuePropName="checked"
              >
                <Switch disabled={selectedNode.id === 'R'} />
              </Form.Item>

              {selectedNode.id !== 'R' && (
                <Space>
                  <Button
                    type="primary"
                    htmlType="submit"
                    icon={<SaveOutlined />}
                    loading={updateMutation.isPending}
                  >
                    Cập nhật
                  </Button>
                  <Popconfirm
                    title="Xóa nút quyền này?"
                    description={`Chỉ xóa được khi không còn quyền con. Xóa "${selectedNode.id}"?`}
                    onConfirm={() => deleteMutation.mutate(selectedNode.id)}
                    okText="Xóa"
                    cancelText="Hủy"
                  >
                    <Button
                      danger
                      icon={<DeleteOutlined />}
                      loading={deleteMutation.isPending}
                    >
                      Xóa quyền
                    </Button>
                  </Popconfirm>
                </Space>
              )}
            </Form>
          )}
        </Card>
      </Col>

      <Modal
        title="Thêm nút quyền mới"
        open={createOpen}
        onCancel={() => setCreateOpen(false)}
        onOk={() => createForm.submit()}
        confirmLoading={insertMutation.isPending}
        okText="Thêm quyền"
        cancelText="Hủy"
      >
        <Form
          form={createForm}
          layout="vertical"
          onFinish={(values) => insertMutation.mutate(values)}
        >
          <Form.Item
            name="id"
            label="Mã quyền (Id)"
            rules={[{ required: true, message: 'Vui lòng nhập mã quyền' }]}
          >
            <Input placeholder="VD: R.PO.APPROVE hoặc R1.3.4" />
          </Form.Item>
          <Form.Item
            name="name"
            label="Tên quyền"
            rules={[{ required: true, message: 'Vui lòng nhập tên quyền' }]}
          >
            <Input placeholder="VD: Duyệt đơn hàng" />
          </Form.Item>
          <Form.Item name="pId" label="Mã quyền cha (PId)">
            <Input placeholder="Mặc định: R" />
          </Form.Item>
          <Form.Item name="orderNumber" label="Thứ tự">
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="isActive" label="Kích hoạt" valuePropName="checked">
            <Switch />
          </Form.Item>
        </Form>
      </Modal>
    </Row>
  );
}

export default RightTreeTab;
