import { Moon, Sun } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { PixelButton } from '@/components/ui/button';
import {
    PixelSelect,
    PixelSelectContent,
    PixelSelectItem,
    PixelSelectTrigger,
    PixelSelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';

export function WorkspaceHeader({
    dark,
    onToggleTheme,
}: {
    dark: boolean;
    onToggleTheme: () => void;
}) {
    const { t, i18n } = useTranslation();

    return (
        <header className='mb-8 flex flex-wrap items-center justify-between gap-4'>
            <div>
                <h1
                    className={cn(
                        'font-(family-name:--pixel-font) text-sm',
                        'uppercase tracking-widest',
                    )}
                >
                    {t('title')}
                </h1>
                <p className='mt-2 text-sm text-muted-foreground'>{t('local')}</p>
            </div>
            <div className='flex flex-wrap items-center gap-3'>
                <span className='sr-only'>{t('language')}</span>
                <PixelSelect
                    value={i18n.resolvedLanguage?.split('-')[0] ?? 'en'}
                    onValueChange={value => void i18n.changeLanguage(value)}
                >
                    <PixelSelectTrigger aria-label={t('language')} className='w-28'>
                        <PixelSelectValue />
                    </PixelSelectTrigger>
                    <PixelSelectContent>
                        <PixelSelectItem value='en'>English</PixelSelectItem>
                        <PixelSelectItem value='id'>Indonesia</PixelSelectItem>
                    </PixelSelectContent>
                </PixelSelect>
                <a
                    className={cn(
                        'pixel-surface inline-flex h-10 items-center',
                        'gap-2 px-3 text-sm',
                    )}
                    href='https://github.com/DryanFTH/sprite-generator'
                    target='_blank'
                    rel='noreferrer'
                    aria-label='GitHub'
                >
                    GitHub ↗
                </a>
                <PixelButton
                    variant='outline'
                    size='icon'
                    onClick={onToggleTheme}
                    aria-label={t(dark ? 'themeToLight' : 'themeToDark')}
                >
                    {dark ? <Sun /> : <Moon />}
                </PixelButton>
            </div>
        </header>
    );
}
