import { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Card, Typography, Flex, Progress, Tag, Button, Modal, Form, Input, Select, message, theme } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, InboxOutlined } from '@ant-design/icons';
import { addCategory, updateCategory, deleteCategory } from '@/store/slices/categoriesSlice';
import { db } from '@/shared/services/db';

const { Text } = Typography;

export function CategoryList() {
  const { token } = theme.useToken();
  const dispatch = useDispatch();
  const categories = useSelector(state => state.categories.items);
  const transactions = useSelector(state => state.transactions.items);
  const [form] = Form.useForm();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  // Scope to current month so budget progress reflects monthly spend
  const now = new Date();
  const thisMonthTransactions = transactions.filter(t => {
    const d = new Date(t.date);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });

  const getSpentAmount = (categoryId) => {
    return thisMonthTransactions
      .filter(t => t.categoryId === categoryId)
      .reduce((sum, t) => sum + Math.abs(t.amount), 0);
  };

  const getTransactionCount = (categoryId) => {
    return transactions.filter(t => t.categoryId === categoryId).length;
  };

  const handleSubmit = async (values) => {
    const categoryData = {
      ...values,
      budget: values.type === 'expense' ? parseFloat(values.budget) || 0 : 0,
      createdAt: editingCategory?.createdAt || new Date().toISOString(),
    };

    if (editingCategory) {
      await db.categories.update(editingCategory.id, categoryData);
      dispatch(updateCategory({ ...categoryData, id: editingCategory.id }));
      message.success('Category updated');
    } else {
      const id = await db.categories.add(categoryData);
      dispatch(addCategory({ ...categoryData, id }));
      message.success('Category added');
    }

    form.resetFields();
    setIsModalOpen(false);
    setEditingCategory(null);
  };

  const openEditModal = (category) => {
    setEditingCategory(category);
    form.setFieldsValue({
      ...category,
      budget: category.budget || '',
    });
    setIsModalOpen(true);
  };

  const closeModal = () => {
    form.resetFields();
    setIsModalOpen(false);
    setEditingCategory(null);
  };

  const handleArchive = (category) => {
    Modal.confirm({
      title: 'Archive Category',
      content: `Archive "${category.name}"? Transactions will remain but category will be hidden.`,
      okText: 'Archive',
      onOk: async () => {
        await db.categories.update(category.id, { archived: true });
        dispatch(updateCategory({ ...category, archived: true }));
        message.success('Category archived');
      },
    });
  };

  const handleDelete = (category) => {
    const txCount = getTransactionCount(category.id);
    
    if (txCount > 0) {
      message.error('Cannot delete category with transactions. Please archive instead.');
      return;
    }

    const sameTypeCategories = categories.filter(c => c.type === category.type);
    if (sameTypeCategories.length <= 1) {
      message.error(`Cannot delete the last ${category.type} category. At least one is required.`);
      return;
    }

    Modal.confirm({
      title: 'Delete Category',
      content: `Are you sure you want to permanently delete "${category.name}"? This action cannot be undone.`,
      okText: 'Delete',
      okType: 'danger',
      onOk: async () => {
        await db.categories.delete(category.id);
        dispatch(deleteCategory(category.id));
        message.success('Category deleted');
      },
    });
  };

  const expenseCategories = categories.filter(c => c.type === 'expense');
  const incomeCategories = categories.filter(c => c.type === 'income');
  const activeExpenseCategories = expenseCategories.filter(c => !c.archived);
  const activeIncomeCategories = incomeCategories.filter(c => !c.archived);

  return (
    <Flex vertical gap={12} style={{ padding: 16 }}>
      <Button
        type="primary"
        icon={<PlusOutlined />}
        onClick={() => setIsModalOpen(true)}
        block
      >
        Add Category
      </Button>

      {/* Expense Categories */}
      <Card
        title={<Text strong>Expense Categories</Text>}
        styles={{ body: { padding: 0 } }}
      >
        {activeExpenseCategories.length === 0 ? (
          <div style={{ padding: '16px' }}>
            <Text type="secondary">No expense categories</Text>
          </div>
        ) : (
          activeExpenseCategories.map((item, index) => {
            const spent = getSpentAmount(item.id);
            const txCount = getTransactionCount(item.id);
            const percentage = item.budget > 0 ? Math.min((spent / item.budget) * 100, 100) : 0;
            const isOverBudget = item.budget > 0 && spent > item.budget;
            const isLast = index === activeExpenseCategories.length - 1;

            return (
              <Flex
                key={item.id}
                justify="space-between"
                align="flex-start"
                style={{
                  padding: '12px 16px',
                  borderBottom: isLast ? 'none' : `1px solid ${token.colorBorderSecondary}`,
                }}
              >
                <div style={{ flex: 1, marginRight: 8 }}>
                  <Flex justify="space-between" align="center" style={{ marginBottom: 2 }}>
                    <Text strong>{item.name}</Text>
                    {txCount > 0 && <Tag color="blue">{txCount} tx</Tag>}
                  </Flex>
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    Budget: {formatCurrency(item.budget)}
                  </Text>
                  {item.budget > 0 && (
                    <>
                      <Progress
                        percent={percentage}
                        size="small"
                        status={isOverBudget ? 'exception' : 'normal'}
                        style={{ marginTop: 4, marginBottom: 2 }}
                      />
                      <Text
                        style={{
                          fontSize: 12,
                          color: isOverBudget ? token.colorError : token.colorTextSecondary,
                        }}
                      >
                        Spent: {formatCurrency(spent)} ({percentage.toFixed(0)}%)
                      </Text>
                    </>
                  )}
                </div>
                <Flex gap={4} align="center">
                  <Button
                    type="text"
                    size="small"
                    icon={<EditOutlined />}
                    onClick={() => openEditModal(item)}
                    title="Edit category"
                    aria-label="Edit category"
                    style={{ minWidth: 44, minHeight: 44 }}
                  />
                  <Button
                    type="text"
                    size="small"
                    icon={<InboxOutlined />}
                    onClick={() => handleArchive(item)}
                    title="Archive category"
                    aria-label="Archive category"
                    style={{ minWidth: 44, minHeight: 44 }}
                  />
                  <Button
                    type="text"
                    size="small"
                    danger
                    icon={<DeleteOutlined />}
                    onClick={() => handleDelete(item)}
                    disabled={txCount > 0}
                    title={txCount > 0 ? 'Cannot delete category with transactions' : 'Delete category'}
                    aria-label={txCount > 0 ? 'Cannot delete category with transactions' : 'Delete category'}
                    style={{ minWidth: 44, minHeight: 44 }}
                  />
                </Flex>
              </Flex>
            );
          })
        )}
      </Card>

      {/* Income Categories */}
      <Card
        title={<Text strong>Income Categories</Text>}
        styles={{ body: { padding: 0 } }}
      >
        {activeIncomeCategories.length === 0 ? (
          <div style={{ padding: '16px' }}>
            <Text type="secondary">No income categories</Text>
          </div>
        ) : (
          activeIncomeCategories.map((item, index) => {
            const txCount = getTransactionCount(item.id);
            const isLast = index === activeIncomeCategories.length - 1;
            return (
              <Flex
                key={item.id}
                justify="space-between"
                align="center"
                style={{
                  padding: '12px 16px',
                  borderBottom: isLast ? 'none' : `1px solid ${token.colorBorderSecondary}`,
                }}
              >
                <div style={{ flex: 1 }}>
                  <Flex align="center" gap={8}>
                    <Text strong>{item.name}</Text>
                    {txCount > 0 && <Tag color="green">{txCount} tx</Tag>}
                  </Flex>
                </div>
                <Flex gap={4} align="center">
                  <Button
                    type="text"
                    size="small"
                    icon={<EditOutlined />}
                    onClick={() => openEditModal(item)}
                    title="Edit category"
                    aria-label="Edit category"
                    style={{ minWidth: 44, minHeight: 44 }}
                  />
                  <Button
                    type="text"
                    size="small"
                    icon={<InboxOutlined />}
                    onClick={() => handleArchive(item)}
                    title="Archive category"
                    aria-label="Archive category"
                    style={{ minWidth: 44, minHeight: 44 }}
                  />
                  <Button
                    type="text"
                    size="small"
                    danger
                    icon={<DeleteOutlined />}
                    onClick={() => handleDelete(item)}
                    disabled={txCount > 0}
                    title={txCount > 0 ? 'Cannot delete category with transactions' : 'Delete category'}
                    aria-label={txCount > 0 ? 'Cannot delete category with transactions' : 'Delete category'}
                    style={{ minWidth: 44, minHeight: 44 }}
                  />
                </Flex>
              </Flex>
            );
          })
        )}
      </Card>

      <Modal
        title={editingCategory ? 'Edit Category' : 'Add Category'}
        open={isModalOpen}
        onCancel={closeModal}
        footer={null}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
        >
          <Form.Item
            label="Category Name"
            name="name"
            rules={[{ required: true, message: 'Please enter category name' }]}
          >
            <Input placeholder="e.g., Food & Drinks, Salary" />
          </Form.Item>

          <Form.Item
            label="Type"
            name="type"
            rules={[{ required: true, message: 'Please select type' }]}
          >
            <Select placeholder="Select type">
              <Select.Option value="expense">Expense</Select.Option>
              <Select.Option value="income">Income</Select.Option>
            </Select>
          </Form.Item>

          <Form.Item
            label="Budget"
            name="budget"
            tooltip="Only applicable for expense categories"
          >
            <Input type="number" placeholder="0" prefix="Rp" />
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit" block>
              {editingCategory ? 'Update Category' : 'Save Category'}
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </Flex>
  );
}

export default CategoryList;
