import { useState } from 'react';

import { PixelButton } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export function WorkspaceFooter() {
    const [year] = useState(() => new Date().getFullYear());

    return (
        <footer
            className={cn(
                'mt-10 flex items-center justify-between gap-4',
                'border-t border-border pt-4',
                'text-sm text-muted-foreground',
            )}
        >
            <p>© {year} DryanFTH. All rights reserved.</p>
            <PixelButton variant='outline' size='sm' asChild>
                <a
                    href='https://github.com/DryanFTH/sprite-generator/blob/master/LICENSE'
                    target='_blank'
                    rel='noreferrer'
                >
                    MIT License
                </a>
            </PixelButton>
        </footer>
    );
}
