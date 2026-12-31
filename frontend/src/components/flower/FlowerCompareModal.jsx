import React from 'react';
import { useI18n } from '../../contexts/I18nContext';
import { X, Award, ExternalLink } from 'lucide-react';

export default function FlowerCompareModal({ items = [], onClose }) {
  const { t, locale } = useI18n();
  if (!items || items.length === 0) return null;

  const notVerified = t('flowerIntel.notVerified', 'Not verified');
  const getLocalName = (item) => item.localNames?.[locale] || item.localNames?.ta || item.commonNameEn;

  const rows = [
    { label: t('flowerIntel.scientificName', 'Scientific Name'), render: (i) => <span className="italic">{i.scientificName || notVerified}</span> },
    { label: t('flowerIntel.localName', 'Regional Name'), render: (i) => getLocalName(i) || notVerified },
    { label: t('flowerIntel.spacing', 'Spacing'), render: (i) => i.spacing || notVerified },
    { label: t('flowerIntel.plantingMaterial', 'Planting Material'), render: (i) => i.plantingMaterial || notVerified },
    { label: t('flowerIntel.sunlight', 'Sunlight'), render: (i) => i.sunlight || notVerified },
    { label: t('flowerIntel.waterReq', 'Water Requirement'), render: (i) => i.water || notVerified },
    { label: t('flowerIntel.soilReq', 'Soil'), render: (i) => (i.soilTypes?.length ? i.soilTypes.join(', ') : notVerified) },
    { label: t('flowerIntel.soilPh', 'Soil pH'), render: (i) => i.soilPhRange || notVerified },
    { label: t('flowerIntel.floweringPeriod', 'Flowering / Pruning'), render: (i) => i.floweringPeriod || notVerified },
    { label: t('flowerIntel.harvesting', 'Harvesting'), render: (i) => i.harvestingNotes || notVerified },
    { label: t('flowerIntel.yieldRange', 'Expected Yield'), render: (i) => i.yieldRange || notVerified },
    {
      label: t('flowerIntel.nutrients', 'NPK Schedule'),
      render: (i) => i.nutrientSchedule
        ? `${i.nutrientSchedule.nKg}:${i.nutrientSchedule.p2o5Kg}:${i.nutrientSchedule.k2oKg} kg (${i.nutrientSchedule.basisUnit.replace('_', ' ')})`
        : notVerified
    },
    { label: t('flowerIntel.marketSuitability', 'Market Suitability'), render: (i) => i.marketSuitability || notVerified },
    {
      label: t('flowerIntel.source', 'Source'),
      render: (i) => i.source?.url ? (
        <a href={i.source.url} target="_blank" rel="noreferrer" className="text-[#2E7D32] hover:underline inline-flex items-center gap-1 font-bold">
          <span>{i.source.orgCode}</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      ) : (i.source?.orgCode || notVerified)
    }
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
      <div className="bg-white rounded-3xl border border-[#E5E7EB] shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h3 className="text-base sm:text-lg font-extrabold text-[#1B4332]">
            {t('flowerIntel.compareTitle', 'Compare Flower Varieties')} ({items.length})
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-gray-100 text-gray-600 cursor-pointer"
            aria-label={t('common.close', 'Close')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-auto p-4 sm:p-5">
          <table className="w-full text-xs border-collapse min-w-[560px]">
            <thead>
              <tr className="border-b-2 border-green-100">
                <th className="text-left py-2.5 pr-3 font-extrabold text-[#5F6F52] uppercase tracking-wider w-36 sticky left-0 bg-white">
                  {t('flowerIntel.trait', 'Trait')}
                </th>
                {items.map(item => (
                  <th key={item.varietyId} className="text-left py-2.5 px-3 font-extrabold text-[#1B4332] align-top">
                    <div className="flex flex-col gap-1">
                      <span className="text-sm">{item.varietyName}</span>
                      <span className="text-[11px] font-medium text-gray-500">{item.commonNameEn}</span>
                      {item.isGiTagged && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 w-fit">
                          <Award className="w-3 h-3" /> GI
                        </span>
                      )}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, idx) => (
                <tr key={idx} className={idx % 2 === 0 ? 'bg-green-50/30' : 'bg-white'}>
                  <td className="py-2.5 pr-3 font-bold text-[#1B4332] align-top sticky left-0 bg-inherit">{row.label}</td>
                  {items.map(item => (
                    <td key={item.varietyId} className="py-2.5 px-3 text-gray-700 align-top leading-relaxed">
                      {row.render(item)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
