CREATE TABLE "RoommatePost" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "township" TEXT NOT NULL,
    "budget" INTEGER NOT NULL,
    "gender" TEXT NOT NULL,
    "about" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RoommatePost_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "RoommatePost_userId_key" ON "RoommatePost"("userId");

ALTER TABLE "RoommatePost" ADD CONSTRAINT "RoommatePost_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
