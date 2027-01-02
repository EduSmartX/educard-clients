/**
 * Master data (EduCard admins): every master table, grouped as on the web console
 * (Academic, Organization, Store, EduCard), with its active and archived counts.
 * Tapping one opens its records. The masters come from the backend's schema, so a new
 * master shows up here without an app change.
 */

import {
  countOf,
  groupMasterTables,
  type MasterTableSchema,
} from '@educard/shared';
import { useNavigation } from '@react-navigation/native';
import { ChevronRight } from 'lucide-react-native';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import {
  PlatformDetailScreen,
  ToneBadge,
  useMasterTables,
} from '@/features/platform';
import {
  masterGroupColour,
  masterIcon,
} from '@/features/platform/components/master-icons';
import { platformStyles } from '@/features/platform/components/platform-styles';
import type { SharedStackNavigation } from '@/navigation/types';

function MasterTableRow({
  table,
  colour,
  onPress,
}: Readonly<{
  table: MasterTableSchema;
  colour: string;
  onPress: () => void;
}>) {
  const Icon = masterIcon(table.key);
  return (
    <TouchableOpacity
      style={platformStyles.card}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${table.label}, ${countOf(
        table.counts.active,
        'active record',
      )}`}
    >
      <View style={platformStyles.cardTop}>
        <View style={[styles.icon, { backgroundColor: `${colour}1a` }]}>
          <Icon size={18} color={colour} />
        </View>
        <View style={platformStyles.cardBody}>
          <Text style={platformStyles.title} numberOfLines={1}>
            {table.label}
          </Text>
          {table.description ? (
            <Text style={platformStyles.meta} numberOfLines={2}>
              {table.description}
            </Text>
          ) : null}
        </View>
        <ChevronRight size={18} color="#94a3b8" />
      </View>
      <View style={platformStyles.badges}>
        <ToneBadge
          tone="emerald"
          label={`${table.counts.active.toLocaleString()} active`}
        />
        {table.counts.archived ? (
          <ToneBadge
            tone="slate"
            label={`${table.counts.archived.toLocaleString()} archived`}
          />
        ) : null}
        {table.allow_create ? null : (
          <ToneBadge tone="amber" label="Edit only" />
        )}
      </View>
    </TouchableOpacity>
  );
}

export default function MasterTablesScreen() {
  const navigation = useNavigation<SharedStackNavigation>();
  const { data: tables, isLoading, isRefetching, refetch } = useMasterTables();

  return (
    <PlatformDetailScreen
      title="Master data"
      subtitle="Dropdowns and settings used across EduCard"
      isLoading={isLoading}
      notFound={!tables}
      notFoundMessage="Could not load the master data"
      isRefetching={isRefetching}
      onRefresh={() => void refetch()}
    >
      {tables?.length === 0 ? (
        <Text style={platformStyles.meta}>No master tables available.</Text>
      ) : null}
      {groupMasterTables(tables ?? []).map(([group, items]) => {
        const colour = masterGroupColour(group);
        return (
          <View key={group} style={styles.group}>
            <View style={styles.groupHeading}>
              <View style={[styles.dot, { backgroundColor: colour }]} />
              <Text style={styles.groupTitle}>{group}</Text>
            </View>
            {items.map(table => (
              <MasterTableRow
                key={table.key}
                table={table}
                colour={colour}
                onPress={() =>
                  navigation.navigate('PlatformMasterRecords', {
                    masterKey: table.key,
                  })
                }
              />
            ))}
          </View>
        );
      })}
    </PlatformDetailScreen>
  );
}

const styles = StyleSheet.create({
  group: { gap: 10 },
  groupHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  dot: { width: 7, height: 7, borderRadius: 4 },
  groupTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  icon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
