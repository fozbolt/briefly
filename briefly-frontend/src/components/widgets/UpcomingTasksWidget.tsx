import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, typography, spacing } from '../../theme';
import { Card, SectionHeader } from '../common';
import type { Task } from '../../types';
import { getExpandableListState } from '../../utils/expandableList';

interface UpcomingTasksWidgetProps {
  tasks: Task[];
}

export const UpcomingTasksWidget: React.FC<UpcomingTasksWidgetProps> = ({ tasks }) => {
  const [expanded, setExpanded] = useState(false);
  const { visibleItems, actionText } = getExpandableListState(tasks, expanded);

  useEffect(() => {
    if (tasks.length <= 3 && expanded) {
      setExpanded(false);
    }
  }, [tasks.length, expanded]);

  return (
    <View style={styles.section}>
      <SectionHeader
        title="Upcoming Tasks"
        actionText={actionText}
        onAction={actionText ? () => setExpanded((prev) => !prev) : undefined}
      />
      <Card>
        {visibleItems.map((task, index) => (
          <View
            key={task.id}
            style={[styles.taskRow, index < visibleItems.length - 1 && styles.taskBorder]}
          >
            <View style={styles.taskTimeContainer}>
              {task.time ? (
                <Text style={styles.taskTime}>{task.time}</Text>
              ) : (
                <Ionicons name="ellipse-outline" size={18} color={colors.textMuted} />
              )}
            </View>
            <View style={styles.taskInfo}>
              <Text style={styles.taskTitle}>{task.title}</Text>
              <Text style={styles.taskSubtitle}>{task.subtitle}</Text>
            </View>
          </View>
        ))}
      </Card>
    </View>
  );
};

const styles = StyleSheet.create({
  section: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.xl,
  },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  taskBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  taskTimeContainer: {
    width: 48,
    alignItems: 'center',
    marginRight: spacing.md,
  },
  taskTime: {
    ...typography.bodyM,
    fontWeight: '600',
    color: colors.primary,
  },
  taskInfo: {
    flex: 1,
  },
  taskTitle: {
    ...typography.bodyL,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  taskSubtitle: {
    ...typography.bodyS,
    color: colors.textSecondary,
    marginTop: 2,
  },
});
