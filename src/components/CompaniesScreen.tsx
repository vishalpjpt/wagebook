import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppScreen from './AppScreen';
import { useCompanies } from '../context/companies-context';
import type { AttendanceCompany as Company } from '../utils/attendance';

type WageType = Company['wageType'];

const COLORS = {
  text: '#141916',
  secondaryText: '#525B55',
  mutedText: '#6E7771',
  green: '#0F6A4A',
  swatches: ['#0F6A4A', '#2E5B7C', '#8C5A2B', '#5B4B7A', '#4A5D52', '#8A3B3B'],
};

const WAGE_TYPES: { value: WageType; label: string }[] = [
  { value: 'daily', label: 'Per Day' },
  { value: 'hourly', label: 'Per Hour' },
  { value: 'piece', label: 'Piece-Rate' },
];

function getWageTypeLabel(wageType: WageType) {
  return WAGE_TYPES.find((type) => type.value === wageType)?.label ?? 'Per Day';
}

function getRateLabel(company: Company) {
  const rate = company.rate.toLocaleString('en-IN', { maximumFractionDigits: 2 });
  const unit =
    company.wageType === 'daily'
      ? 'day'
      : company.wageType === 'hourly'
        ? 'hr'
        : company.unitName;
  return `₹${rate}/${unit}`;
}

interface CompanyFormProps {
  company?: Company;
  nextColor: string;
  onClose: () => void;
  onSave: (company: Company) => void;
}

function CompanyForm({ company, nextColor, onClose, onSave }: CompanyFormProps) {
  const insets = useSafeAreaInsets();
  const [name, setName] = useState(company?.name ?? '');
  const [siteLabel, setSiteLabel] = useState(company?.siteLabel ?? '');
  const [wageType, setWageType] = useState<WageType>(company?.wageType ?? 'daily');
  const [rate, setRate] = useState(company ? String(company.rate) : '700');
  const [overtimeRate, setOvertimeRate] = useState(
    company ? (company.overtimeRate > 0 ? String(company.overtimeRate) : '') : '100'
  );
  const [unitName, setUnitName] = useState(company?.unitName ?? 'piece');
  const [color, setColor] = useState(company?.color ?? nextColor);
  const [formError, setFormError] = useState('');

  const handleSave = () => {
    const trimmedName = name.trim();
    const numericRate = Number(rate);

    if (!trimmedName) {
      setFormError('Enter a company or contractor name.');
      return;
    }

    if (!Number.isFinite(numericRate) || numericRate <= 0) {
      setFormError('Enter a wage rate greater than 0.');
      return;
    }

    onSave({
      id: company?.id ?? `company-${Date.now()}`,
      name: trimmedName,
      siteLabel: siteLabel.trim(),
      wageType,
      rate: numericRate,
      overtimeRate:
        wageType === 'daily' || wageType === 'hourly'
          ? Math.max(0, Number(overtimeRate) || 0)
          : 0,
      unitName: wageType === 'daily' ? 'day' : wageType === 'hourly' ? 'hr' : unitName.trim() || 'piece',
      color,
    });
  };

  return (
    <Modal
      animationType="slide"
      onRequestClose={onClose}
      transparent
      visible
    >
      <View className="flex-1 justify-end bg-black/40">
        <Pressable
          accessibilityLabel="Close company form"
          accessibilityRole="button"
          className="absolute inset-0"
          onPress={onClose}
        />
        <KeyboardAvoidingView
          behavior={process.env.EXPO_OS === 'ios' ? 'padding' : undefined}
        >
          <View className="max-h-[90%] overflow-hidden rounded-t-3xl bg-white">
            <ScrollView
              contentContainerStyle={{
                gap: 14,
                paddingHorizontal: 16,
                paddingTop: 16,
                paddingBottom: Math.max(insets.bottom, 16),
              }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <View className="h-1 w-10 self-center rounded-full bg-[#D2D6CE]" />
              <View className="flex-row items-center justify-between gap-3">
                <Text className="flex-1 text-[16px] font-semibold text-[#141916]">
                  {company ? 'Edit Company Profile' : 'Register Company'}
                </Text>
                <Pressable
                  accessibilityLabel="Close company form"
                  accessibilityRole="button"
                  className="h-10 w-10 items-center justify-center rounded-full bg-[#F0F2EE]"
                  hitSlop={8}
                  onPress={onClose}
                >
                  <MaterialCommunityIcons name="close" size={18} color={COLORS.text} />
                </Pressable>
              </View>

              {formError ? (
                <Text accessibilityRole="alert" className="rounded-xl bg-[#FEECEB] px-3 py-2 text-[12px] font-medium text-[#B42318]">
                  {formError}
                </Text>
              ) : null}

              <FormField
                label="Company / Contractor Name"
                onChangeText={(value) => {
                  setName(value);
                  setFormError('');
                }}
                placeholder="e.g., Patel Construction Co."
                value={name}
              />
              <FormField
                label="Site / Role (optional)"
                onChangeText={setSiteLabel}
                placeholder="e.g., Block B Welding"
                value={siteLabel}
              />

              <View className="gap-1.5">
                <Text className="text-[12px] text-[#525B55]">Wage Type</Text>
                <View className="flex-row gap-1 rounded-xl bg-[#F0F2EE] p-1">
                  {WAGE_TYPES.map((type) => (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityState={{ selected: wageType === type.value }}
                      className={`min-h-[40px] flex-1 items-center justify-center rounded-lg px-1 ${
                        wageType === type.value ? 'bg-white' : ''
                      }`}
                      key={type.value}
                      onPress={() => setWageType(type.value)}
                    >
                      <Text className={`text-center text-[11px] font-semibold ${
                        wageType === type.value ? 'text-[#141916]' : 'text-[#525B55]'
                      }`}>
                        {type.label}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              <View className="flex-row gap-3">
                <FormField
                  className="flex-1"
                  keyboardType="decimal-pad"
                  label={`Rate (₹/${wageType === 'daily' ? 'day' : wageType === 'hourly' ? 'hr' : unitName || 'unit'})`}
                  onChangeText={(value) => {
                    setRate(value);
                    setFormError('');
                  }}
                  placeholder="700"
                  value={rate}
                />
                {wageType === 'daily' ? (
                  <FormField
                    className="flex-1"
                    keyboardType="decimal-pad"
                    label="Overtime / hr"
                    onChangeText={setOvertimeRate}
                    placeholder="Optional"
                    value={overtimeRate}
                  />
                ) : null}
                {wageType === 'piece' ? (
                  <FormField
                    className="flex-1"
                    label="Unit Name"
                    onChangeText={setUnitName}
                    placeholder="piece"
                    value={unitName}
                  />
                ) : null}
              </View>

              {wageType === 'hourly' ? (
                <View className="gap-1">
                  <FormField
                    keyboardType="decimal-pad"
                    label="Overtime Rate (₹/hr, optional)"
                    onChangeText={setOvertimeRate}
                    placeholder={`Same as ₹${rate || 0}/hr`}
                    value={overtimeRate}
                  />
                  <Text className="text-[11px] text-[#6E7771]">
                    Leave blank or 0 to use the normal hourly rate for overtime.
                  </Text>
                </View>
              ) : null}

              <View className="gap-2">
                <Text className="text-[12px] text-[#525B55]">Color Marker</Text>
                <View className="flex-row flex-wrap gap-3 py-1">
                  {COLORS.swatches.map((swatch) => (
                    <Pressable
                      accessibilityLabel={`Select color ${swatch}`}
                      accessibilityRole="button"
                      accessibilityState={{ selected: color === swatch }}
                      className={`h-9 w-9 items-center justify-center rounded-full ${
                        color === swatch ? 'border-2 border-[#141916]' : ''
                      }`}
                      key={swatch}
                      onPress={() => setColor(swatch)}
                      style={{ backgroundColor: swatch }}
                    >
                      {color === swatch ? (
                        <MaterialCommunityIcons name="check" size={16} color="#FFFFFF" />
                      ) : null}
                    </Pressable>
                  ))}
                </View>
              </View>

              <Pressable
                accessibilityRole="button"
                className="min-h-[48px] items-center justify-center rounded-xl bg-[#0F6A4A]"
                onPress={handleSave}
              >
                <Text className="text-[14px] font-semibold text-white">
                  {company ? 'Save Changes' : 'Save Company Profile'}
                </Text>
              </Pressable>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

interface FormFieldProps {
  className?: string;
  keyboardType?: 'default' | 'decimal-pad';
  label: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  value: string;
}

function FormField({
  className = '',
  keyboardType = 'default',
  label,
  onChangeText,
  placeholder,
  value,
}: FormFieldProps) {
  return (
    <View className={`gap-1 ${className}`}>
      <Text className="text-[12px] text-[#525B55]">{label}</Text>
      <TextInput
        accessibilityLabel={label}
        className="min-h-[44px] rounded-xl border border-[#E0E4DD] bg-[#F6F7F4] px-3 text-[14px] text-[#141916]"
        keyboardType={keyboardType}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#8A928C"
        value={value}
      />
    </View>
  );
}

export default function CompaniesScreen() {
  const { activeCompanyId, companies, setActiveCompanyId, setCompanies } = useCompanies();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingCompanyId, setEditingCompanyId] = useState<string | null>(null);
  const editingCompany = companies.find((company) => company.id === editingCompanyId);

  const openForm = (company?: Company) => {
    setEditingCompanyId(company?.id ?? null);
    setIsFormOpen(true);
  };

  const closeForm = () => {
    setIsFormOpen(false);
    setEditingCompanyId(null);
  };

  const saveCompany = (company: Company) => {
    setCompanies((current) => {
      const exists = current.some((item) => item.id === company.id);
      return exists
        ? current.map((item) => item.id === company.id ? company : item)
        : [...current, company];
    });
    if (!companies.some((item) => item.id === company.id)) {
      setActiveCompanyId(company.id);
    }
    closeForm();
  };

  const removeCompany = (company: Company) => {
    Alert.alert(
      `Remove ${company.name}?`,
      'This company will be removed from this sample list.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => {
            setCompanies((current) => current.filter((item) => item.id !== company.id));
            if (activeCompanyId === company.id) {
              const nextCompany = companies.find((item) => item.id !== company.id);
              setActiveCompanyId(nextCompany?.id ?? '');
            }
          },
        },
      ]
    );
  };

  return (
    <AppScreen title="Companies">
      <ScrollView
        className="flex-1 bg-[#F6F7F4]"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: 24,
          gap: 16,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-row items-center justify-between gap-3">
          <Text className="flex-1 text-[12px] text-[#525B55]">
            {companies.length} registered {companies.length === 1 ? 'company' : 'companies'}
          </Text>
          <Pressable
            accessibilityRole="button"
            className="min-h-[40px] flex-row items-center justify-center gap-1.5 rounded-xl bg-[#0F6A4A] px-3.5"
            onPress={() => openForm()}
          >
            <MaterialCommunityIcons name="plus" size={16} color="#FFFFFF" />
            <Text className="text-[13px] font-semibold text-white">Add Company</Text>
          </Pressable>
        </View>

        {companies.length === 0 ? (
          <View className="items-center gap-2 rounded-2xl border border-[#E0E4DD] bg-white p-6">
            <Text className="text-[15px] font-semibold text-[#141916]">No companies yet</Text>
            <Text className="text-center text-[13px] text-[#525B55]">
              Add an employer or site with its wage rate to track separate payouts.
            </Text>
          </View>
        ) : (
          <View className="gap-3">
            {companies.map((company) => {
              const isActive = company.id === activeCompanyId;

              return (
                <View
                  className="gap-3 rounded-2xl border border-[#E0E4DD] bg-white p-4"
                  key={company.id}
                >
                  <View className="flex-row items-start justify-between gap-3">
                    <View className="min-w-0 flex-1 flex-row items-center gap-3">
                      <View
                        className="h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                        style={{ backgroundColor: company.color }}
                      >
                        <Text className="text-[15px] font-bold text-white">
                          {company.name.slice(0, 1).toUpperCase()}
                        </Text>
                      </View>
                      <View className="min-w-0 flex-1">
                        <Text
                          className="text-[15px] font-semibold text-[#141916]"
                          numberOfLines={1}
                          selectable
                        >
                          {company.name}
                        </Text>
                        <Text className="mt-0.5 text-[12px] text-[#525B55]" numberOfLines={1}>
                          {getWageTypeLabel(company.wageType)} · {getRateLabel(company)}
                          {company.wageType === 'hourly'
                            ? company.overtimeRate > 0
                              ? ` · OT ₹${company.overtimeRate.toLocaleString('en-IN')}/hr`
                              : ' · OT same rate'
                            : ''}
                          {company.siteLabel ? ` · ${company.siteLabel}` : ''}
                        </Text>
                      </View>
                    </View>
                    <View className="shrink-0 items-end">
                      <Text className="text-[15px] font-semibold text-[#141916]" selectable>
                        ₹0
                      </Text>
                      <Text className="text-[11px] text-[#6E7771]">0 logs</Text>
                    </View>
                  </View>

                  <View className="min-h-[40px] flex-row items-center justify-between gap-2 border-t border-[#EBEEE9] pt-2">
                    <Pressable
                      accessibilityLabel={isActive ? 'Active on Home' : `Use ${company.name} on Home`}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isActive }}
                      className={`min-h-[36px] flex-row items-center gap-1.5 rounded-lg px-3 ${
                        isActive ? 'bg-[#E8F3EE]' : 'bg-[#F4F6F3]'
                      }`}
                      onPress={() => setActiveCompanyId(company.id)}
                    >
                      {isActive ? (
                        <MaterialCommunityIcons name="check" size={14} color={COLORS.green} />
                      ) : null}
                      <Text className={`text-[12px] font-semibold ${
                        isActive ? 'text-[#0F6A4A]' : 'text-[#141916]'
                      }`}>
                        {isActive ? 'Active on Home' : 'Use on Home'}
                      </Text>
                    </Pressable>

                    <View className="flex-row items-center gap-1">
                      <Pressable
                        accessibilityLabel={`Edit ${company.name}`}
                        accessibilityRole="button"
                        className="min-h-[36px] flex-row items-center gap-1 rounded-lg px-2.5"
                        onPress={() => openForm(company)}
                      >
                        <MaterialCommunityIcons name="pencil-outline" size={14} color={COLORS.secondaryText} />
                        <Text className="text-[12px] font-medium text-[#525B55]">Edit</Text>
                      </Pressable>
                      <Pressable
                        accessibilityLabel={`Remove ${company.name}`}
                        accessibilityRole="button"
                        className="h-9 w-9 items-center justify-center rounded-lg"
                        hitSlop={4}
                        onPress={() => removeCompany(company)}
                      >
                        <MaterialCommunityIcons name="trash-can-outline" size={15} color={COLORS.mutedText} />
                      </Pressable>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        <Text className="px-1 text-[12px] leading-[19px] text-[#6E7771]">
          Editing a rate updates future logs only. Past attendance keeps its original rate snapshot so previous months stay accurate.
        </Text>
      </ScrollView>

      {isFormOpen ? (
        <CompanyForm
          company={editingCompany}
          nextColor={COLORS.swatches[companies.length % COLORS.swatches.length]}
          onClose={closeForm}
          onSave={saveCompany}
        />
      ) : null}
    </AppScreen>
  );
}
