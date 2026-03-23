import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { colors, typography, spacing } from '../../theme';
import { Card, SectionHeader } from '../common';
import type { Task } from '../../types';
import { getExpandableListState } from '../../utils/expandableList';
import { translateExpandableAction } from '../../utils/uiLabels';

interface UpcomingTasksWidgetProps {
  tasks: Task[];
  onOpenTask?: (task: Task) => void;
}

export const UpcomingTasksWidget: React.FC<UpcomingTasksWidgetProps> = React.memo(({
  tasks,
  onOpenTask,
}) => {
  const { t, i18n } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const { visibleItems, actionText } = getExpandableListState(tasks, expanded);

  useEffect(() => {
    if (tasks.length <= 3 && expanded) {
      setExpanded(false);
    }
  }, [tasks.length, expanded]);

  if (tasks.length === 0) {
    return null;
  }

  const formatTaskDate = (dueAt?: string): string | null => {
    if (!dueAt) {
      return null;
    }
    const date = new Date(dueAt);
    if (Number.isNaN(date.getTime())) {
      return null;
    }
    return date.toLocaleDateString(i18n.language || undefined, {
      month: 'short',
      day: 'numeric',
    });
  };

  return (
    <View style={styles.section}>
      <SectionHeader
        title={t('widgets.upcomingTasks')}
        actionText={translateExpandableAction(t, actionText)}
        onAction={actionText ? () => setExpanded((prev) => !prev) : undefined}
      />
      <Card>
        {visibleItems.map((task, index) => (
          <TouchableOpacity
            key={task.id}
            activeOpacity={onOpenTask ? 0.75 : 1}
            disabled={!onOpenTask}
            onPress={() => onOpenTask?.(task)}
            style={[styles.taskRow, index < visibleItems.length - 1 && styles.taskBorder]}
          >
            <View style={styles.taskTimeContainer}>
              {task.time ? (
                <>
                  <Text style={styles.taskTime}>{task.time}</Text>
                  {formatTaskDate(task.dueAt) ? (
                    <Text style={styles.taskDate}>{formatTaskDate(task.dueAt)}</Text>
                  ) : null}
                </>
              ) : (
                <Ionicons name="ellipse-outline" size={18} color={colors.textMuted} />
              )}
            </View>
            <View style={styles.taskInfo}>
              <Text style={styles.taskTitle}>{task.title}</Text>
              <Text style={styles.taskSubtitle}>{task.subtitle}</Text>
            </View>
            {onOpenTask ? (
              <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            ) : null}
          </TouchableOpacity>
        ))}
      </Card>
    </View>
  );
});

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
  taskDate: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: 2,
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
